// Painel da conversa livre: no celular abre como folha de baixo (deixando o morador à vista, expansível para tela
// cheia), sem foco automático no campo, com uma única barra de resposta e no máximo um sub-painel aberto por vez
// ('nenhum' | 'ajuda' | 'cidade' | 'caderno'). O 💡 da barra abre o sub-painel 'ajuda', que junta as sugestões do
// morador às seis ajudas + ensaio privado (ui/conversa-livre-ajudas.ts, #724/#744); o 🌐 Traduzir fica junto ao campo.
// Cada fala do morador vem em três camadas (original, romanização, português) que o jogador oculta à vontade.
// Em A1, 2–3 chips de resposta ficam à vista acima da barra (1 toque envia direto); em A2+, sob 💡 (≤ 2 toques).
// Toda resposta por toque em sugestão entra como apoio (sugestoesMostradas), nunca como domínio.
// O aparelho só manda o turno; quem responde e guarda a memória é o servidor (conta). Quando cai no modo local,
// classifica e informa honestamente a causa real ('sessao' | 'rede' | 'servidor' | 'provedor') e preserva a pergunta
// do jogador em caso de limite local para retomada idempotente (novo turnoId, sem duplicar balão nem histórico).
import { ic } from './icones.ts'
import { rotuloDir, rtlAttr } from './direcao-texto.ts'
import type { AjudasDoTurno, EstadoAula, Ficha, Fala, Metricas, PedidoTurno, RespostaNpc, ResultadoTurno } from '../core/conversa/tipos.ts'
import { acharItens } from '../core/conversa/motor.ts'
import { FALAS_OCUPADO, sugestoesContextuais } from '../core/conversa/local.ts'
import { entradaDeSugestao, processarTurno } from '../core/conversa/turno.ts'
import {
  prepararPedidoTarefa, avaliarConversaPosProblema, avaliarTurnoFazer, iniciarTarefa, marcarApontarTarefa, marcarReencontroCumprido,
  reencontroPendenteParaNpc, registrarMentorVisto, tarefaParaNpc,
  type AparteProfessor, type ConclusaoTarefa, type InstanciaTarefa, type ProgressoTarefas,
  type ResultadoConclusaoTarefa, type RotaId, type TarefaTurno,
} from '../core/conversa/tarefa-estado.ts'
import {
  renderAparteProfessorHtml, renderCadernoTarefasHtml, renderComentarioSemNotarHtml,
  renderFaseConversaPosProblemaHtml, renderFaseFazerHtml, renderFaseFechamentoHtml,
  renderFaseGanchoHtml, renderFaseMentorHtml, renderFaseReencontroHtml,
} from './conversa-tarefa.ts'
import type { VocabStore } from '../core/vocab.ts'
import { avisoConfiancaFala } from '../core/pedagogia.ts'
import { classificarFalhaHttp, ehRedirectResposta, type Conta } from './conta.ts'
import type { Percurso } from '../core/conversa/tipos.ts'
import type { ItemCurriculo } from '../core/curriculo.ts'
import { LEVELS, type Level, type LevelTuning, type Word } from '../core/types.ts'
import { esc, renderVocabText, type OpenVocabRequest } from './vocab.ts'
import { caderno } from '../core/conversa/caderno.ts'
import { ehLatino } from '../core/conversa/escrita.ts'
import type { NpcAnswer, SuggestedQuestion } from '../core/conhecimento.ts'
import { fabricaDoNavegador, ligarVozEm, renderVozHtml, type EntradaVoz, type FabricaReconhecedor, type IdiomaVoz } from './voz-entrada.ts'
import { avisoSemVoz, type VozNpc } from './voz-npc.ts'
import { renderNpcAskHtml, type NavigateTarget, type NpcAskView } from './guia.ts'
import { highlightOf, type GuideHighlight, type GuideHighlightOpts } from './guia-destaque.ts'
import { criarAdaptadoresNavegador, criarVozSessao, type AdaptadorAudio, type AdaptadorMicrofone, type EstadoVoz, type OpcoesEnvio, type RespostaVoz, type VozDoTurno, type VozSessao } from './voz-sessao.ts'
import { criarTelemetria, moradoresParaTeste, normalizarVozes, renderPainelTesteHtml, PAUSAS_APRENDIZ, type PerfilAudio, type VozesNpc } from './voz-metricas.ts'
import { lerAmbienteApp } from './app-ambiente.ts'
import { gravarDadoLocal, valorValido, type PonteDadosLocais } from './dados-locais.ts'
import {
  analisarRascunho, criarAjudasConversa, criarClienteAssistente, criarTocadorAssistente, lembrancasDoRegistro,
  registradorAjudas, renderAjudasHtml, renderBotaoTraduzirHtml, type AcaoAjuda, type TomUI, type DepsAjudas,
} from './conversa-livre-ajudas.ts'

const CHAVE_CAMADAS = 'jogo-idiomas:camadas' as const
const CHAVE_CONTINUA = 'jogo-idiomas:conversa-continua' as const
const CHAVE_VOZ = 'jogo-idiomas:voz-teste' as const
/**
 * Tempo máximo de espera do servidor (#657/#879/#988): sem internet, a conversa cai no motor local em vez de travar.
 * Precisa cobrir um turno real do modelo (Opus 5.5: 8–15 s com ficha rica no esforço low, mais no medium). Com 5 s o
 * aparelho desistia de TODO turno, o servidor cancelava a chamada ao modelo junto e o jogador só via as falas de
 * reserva do motor local, repetidas. 30 s acompanha o `proxy_read_timeout` do nginx. Sem rede de verdade,
 * `navigator.onLine` já corta na hora.
 */
export const TIMEOUT_CONVERSA_MS = 30_000

export interface Camadas { orig: boolean; rom: boolean; pt: boolean }

/** Origem real da entrada no modo local (nunca confundir sessão expirada, rede, servidor e provedor). */
export type MotivoLocal = 'sessao' | 'rede' | 'servidor' | 'provedor'

/** Métricas com rastreamento explícito de causa do modo local (compatível com r3r3t3). */
export type MetricasComMotivo = Metricas & {
  motivoLocal?: MotivoLocal
  detalheLocal?: string
  limiteLocal?: boolean
}

/** Sub-painel exclusivo aberto na conversa livre: nunca mais de um ao mesmo tempo. */
export type SubpainelConversa = 'nenhum' | 'ajuda' | 'cidade' | 'caderno'

/** Alterna o sub-painel exclusivo: abrir o mesmo fecha; abrir outro troca imediatamente. */
export function alternarSubpainel(atual: SubpainelConversa, alvo: Exclude<SubpainelConversa, 'nenhum'>): SubpainelConversa {
  return atual === alvo ? 'nenhum' : alvo
}

export interface DepsConversaLivre {
  fichas: Record<string, Ficha>
  percurso: Percurso
  itens: readonly ItemCurriculo[]
  nivel(): Level
  hora(): number
  tJogo(): number
  dinheiro(): number
  missao(npc: string): string
  /** Enredo do morador com este jogador (core/conversa/enredo.ts) e os objetivos que a cidade declara para ele. */
  enredo?(npc: string): string
  assuntos?(npc: string): string[]
  revisar(lang: string): string[]
  /**
   * Aplica no jogo (vocab, elo, itens, cena que a conversa fechou) e persiste o save local. Recebe o que o
   * jogador disse e por onde; pode devolver uma linha para mostrar na conversa ("a cena aconteceu").
   */
  /** `confiancaFala`: `confidence` do microfone no turno falado (metadado de Evidence; não muda crédito). */
  aoResultado(r: ResultadoTurno, ficha: Ficha, turno: { entrada: string; canal: 'escrita' | 'fala'; porSugestao?: boolean; confiancaFala?: number }): string | void
  aoFechar(): void
  /** A conta no aparelho (ui/conta.ts): espelho da partida, fila de envio e sincronia. */
  conta: Conta
  armazenamento?: Pick<Storage, 'getItem' | 'setItem'>
  fetch?: typeof fetch
  /** Base da API (padrão: a do ambiente, `/jogo/api` na web; o app Apple pode injetar outra). */
  apiBase?: string
  /** Espera máxima de cada chamada ao servidor; estourou, segue local. Padrão `TIMEOUT_CONVERSA_MS`. */
  timeoutMs?: number
  /** Diz se o aparelho está sem rede (padrão: `navigator.onLine === false`, só com o fetch do navegador). */
  semRede?(): boolean
  /** Ponte de espelho nativo (teste); padrão: a do WKWebView, se houver. */
  ponteDados?: PonteDadosLocais | null
  /** reconhecimento de voz do navegador (padrão) ou fábrica de teste; `null` desliga o 🎤 */
  fabricaVoz?: FabricaReconhecedor | null
  /** para o áudio do jogo antes de abrir o microfone */
  pararAudio?(): void
  /** Voz de nativo dos moradores (ui/voz-npc.ts, áudio gerado no servidor). Sem ela a conversa é só texto. */
  voz?: VozNpc
  /** Opção de teste: mostra, por turno, os tempos do modelo, da voz e do corte (em ms). */
  medir?: boolean
  /** Léxico da cidade: torna palavras conhecidas tocáveis nas falas do morador (ui/vocab.ts). */
  lexicon?: readonly Word[]
  /** Política de glosa da cidade para o nível atual (padrão derivado de `nivel()`). */
  gloss?(): LevelTuning['gloss']
  /** Abre o painel único de vocabulário ao tocar numa palavra `.vocab-alvo` dentro de `.cl-falas`. */
  onOpenVocab?(req: OpenVocabRequest): void
  /** Fecha o painel de vocabulário quando a conversa livre fecha. */
  onCloseVocab?(): void
  /**
   * Base canônica da cidade (#612): quando devolve algo, a ajuda ganha o acesso ao sub-painel exclusivo
   * "💬 Perguntar sobre a cidade" com perguntas canônicas, limites e encaminhamentos do morador.
   */
  conhecimento?(npc: string): ConsultaCidade | null
  /** Áudio e microfone da conversa por voz (padrão: WebAudio do navegador; testes injetam). */
  adaptadoresVoz?: () => { audio: AdaptadorAudio; microfone: AdaptadorMicrofone }
  /** Motor/UI das tarefas comunicativas de 5 fases (opcional: cidades sem tarefas continuam iguais). */
  tarefas?: ControleTarefasConversa
  /** Cena-aula (T-20 / #846): pauta e beat ativo da árvore para este morador (null = conversa livre comum). */
  pautaPara?(npc: string): { pautaId: string; beatAtual: string; beatResolvido: boolean } | null
  /** Rede de segurança da cena-aula: fecha a conversa livre e retoma a árvore roteirizada no `beatAtual`. */
  voltarParaArvore?(npc: string, beatAtual: string, motivo: string): void
}

export interface ControleTarefasConversa {
  instancias(): readonly InstanciaTarefa[]
  progresso(): ProgressoTarefas
  atualizar(fn: (p: ProgressoTarefas) => void): void
  concluir(c: ConclusaoTarefa): ResultadoConclusaoTarefa
  temAudio?(npc: string, orig: string): boolean
  tocarAudio?(npc: string, orig: string, pt?: string): boolean
  abrirNpc?(npc: string): void
  vocab?(): VocabStore
}

/** Como abrir a conversa: `voz` destaca o 🎙️ de 1 toque; `modoTeste` abre o painel ⏱️ com métricas e amostras. */
export interface OpcoesAbrir { voz?: boolean; modoTeste?: boolean }

/** Pedido com os campos da voz contínua e contexto opcional de tarefa comunicativa. */
export type PedidoTurnoVoz = Omit<PedidoTurno, 'tarefa'> & { tarefa?: TarefaTurno | PedidoTurno['tarefa'] }

const ESTADO_VOZ: Record<EstadoVoz, string> = {
  parado: '', ouvindo: '● ouvindo', pensando: '… pensando', falando: '🔊 falando', interrompido: '✋ interrompido', texto: '📝 texto',
}
export const rotuloEstadoVoz = (e: EstadoVoz) => ESTADO_VOZ[e]

/** Barra de 1 toque "🎙️ Conversa por voz" + instrução curta + indicador vivo. Função pura. */
export function renderBarraVozHtml(o: { ativa: boolean; destaque: boolean; estado: EstadoVoz; suportado: boolean }): string {
  if (!o.suportado) return '<div class="cl-voz"><small class="cl-voz-dica">Conversa por voz indisponível neste navegador: escreva.</small></div>'
  return `<div class="cl-voz${o.destaque ? ' cl-voz-destaque' : ''}" data-estado="${o.estado}">
        <button type="button" class="cl-voz-btn alvo-toque" aria-pressed="${o.ativa}">${o.ativa ? `${ic('parar')} Parar voz` : `${ic('microfone-voz')} Conversa por voz`}</button>
        <span class="cl-voz-estado" role="status" aria-live="polite">${esc(rotuloEstadoVoz(o.estado))}</span>
        ${o.destaque || o.ativa ? '<small class="cl-voz-dica">Toque uma vez e fale. Pode interromper a qualquer momento.</small>' : ''}
      </div>`
}

/** Balão da fala do morador, endereçável por turno e índice (para tocar, marcar o que tocou e o que foi cortado). */
export function renderBalaoHtml(f: Fala, c: Camadas, lang: string, i: number, lexicon?: readonly Word[]): string {
  return `<p class="cl-balao" data-i="${i}"><button type="button" class="cl-ouvir alvo-toque" aria-label="ouvir">${ic('som')}</button>${renderFala(f, c, lang, lexicon)}</p>`
}

const FASES_AULA: Record<number, string> = {
  1: 'Situação',
  2: 'Modelo',
  3: 'Tentativa',
  4: 'Variação',
  5: 'Recapitulação',
}

/** Normaliza fase da cena-aula (número 1..5 ou nome) para exibição discreta na barra de progresso. Função pura. */
export function rotuloFaseAula(aula: Pick<EstadoAula, 'fase' | 'numeroFase' | 'rotuloFase'>): { passo: number; total: 5; rotulo: string } {
  let passo = aula.numeroFase ?? 0
  if (!passo) {
    if (typeof aula.fase === 'number' && aula.fase >= 1 && aula.fase <= 5) passo = aula.fase
    else if (typeof aula.fase === 'string') {
      const f = aula.fase.trim().toLowerCase()
      if (f === '1' || f.startsWith('sit')) passo = 1
      else if (f === '2' || f.startsWith('mod')) passo = 2
      else if (f === '3' || f.startsWith('tent')) passo = 3
      else if (f === '4' || f.startsWith('var')) passo = 4
      else if (f === '5' || f.startsWith('fech') || f.startsWith('recap')) passo = 5
    }
  }
  const clamped = passo >= 1 && passo <= 5 ? passo : 1
  const rotulo = aula.rotuloFase?.trim() || `${clamped}/5 · ${FASES_AULA[clamped]}`
  return { passo: clamped, total: 5, rotulo }
}

/** Barra discreta de progresso da cena-aula em 5 tempos (oculta fora de cena-aula). Função pura. */
export function renderProgressoAulaHtml(aula: EstadoAula | null | undefined): string {
  if (!aula) return ''
  const { passo, total, rotulo } = rotuloFaseAula(aula)
  const pontos = Array.from({ length: total }, (_, idx) => {
    const n = idx + 1
    const cls = n < passo ? 'feita' : n === passo ? 'atual' : 'pendente'
    return `<span class="cl-aula-ponto cl-aula-ponto-${cls}" aria-hidden="true"></span>`
  }).join('')
  return `<div class="cl-aula-progresso" role="status" aria-label="Progresso da aula" data-fase="${passo}" data-pauta="${esc(aula.pautaId)}">
    <span class="cl-aula-passos">${pontos}</span>
    <span class="cl-aula-rotulo">Aula · ${esc(rotulo)}${aula.concluida ? ' · ✓ concluída' : ''}</span>
  </div>`
}

/** Bloco discreto de recapitulação da cena-aula (fase 5): resume e lista os 3–6 itens salvos no Caderno. Função pura. */
export function renderRecapitulacaoAulaHtml(
  aula: EstadoAula | null | undefined,
  c: Camadas,
  lang: string,
  lexicon?: readonly Word[],
): string {
  if (!aula) return ''
  const texto = aula.recapitulacao?.trim() ?? ''
  const itens = (aula.itensCaderno ?? []).filter(it => it?.orig?.trim())
  if (!texto && !itens.length) return ''
  const listaHtml = itens.length
    ? `<ul class="cl-aula-recap-lista">${itens.map(it => `<li>${renderFala({ orig: it.orig, rom: it.rom ?? '', pt: it.pt }, { ...c, orig: true }, lang, lexicon)}${it.nota ? `<small class="cl-aula-recap-nota">${esc(it.nota)}</small>` : ''}</li>`).join('')}</ul>`
    : ''
  return `<section class="cl-aula-recap" aria-label="Recapitulação da aula">
    <strong class="cl-aula-recap-titulo">${ic('caderno')} Recapitulação no caderno${itens.length ? ` (${itens.length})` : ''}</strong>
    ${texto ? `<p class="cl-aula-recap-texto">${esc(texto)}</p>` : ''}
    ${listaHtml}
  </section>`
}

/** Aparte do professor (Canal 2, compatível com #819): agrupa itens de ensino sem truncar o texto didático. Função pura. */
export function renderEnsinoHtml(
  ensino: readonly (Fala & { nota?: string })[],
  c: Camadas,
  lang: string,
  lexicon?: readonly Word[],
): string {
  return renderAparteProfessorHtml(ensino, { orig: c.orig, rom: c.rom && temRomanizacao(lang), pt: c.pt }, lang, f => renderFala(f, c, lang, lexicon))
}

/** Extrai itens do Canal 2 (ensino / aparte do professor) de `r.resposta.ensino` e de `r.tarefa` sem duplicar nem truncar. */
function extrairEnsinosDoTurno(r: ResultadoTurno): (Fala & { nota?: string })[] {
  const out: (Fala & { nota?: string })[] = []
  const vistos = new Set<string>()
  const add = (item: unknown) => {
    if (typeof item === 'string' && item.trim()) {
      const nota = item.trim()
      const chave = `|${nota}`
      if (!vistos.has(chave)) { vistos.add(chave); out.push({ orig: '', rom: '', pt: '', nota }) }
      return
    }
    if (!item || typeof item !== 'object') return
    const o = item as Record<string, unknown>
    const orig = typeof o.orig === 'string' ? o.orig.trim() : ''
    const rom = typeof o.rom === 'string' ? o.rom.trim() : ''
    const pt = typeof o.pt === 'string' ? o.pt.trim() : ''
    const nota = typeof o.nota === 'string' ? o.nota.trim() : typeof o.texto === 'string' ? o.texto.trim() : ''
    if (!orig && !nota) return
    const chave = `${orig}|${nota}`
    if (vistos.has(chave)) return
    vistos.add(chave)
    out.push({ orig, rom, pt, nota })
  }
  for (const x of r.resposta.ensino ?? []) add(x)
  const rTarefa = (r as ResultadoTurno & { tarefa?: Record<string, unknown> }).tarefa
  if (rTarefa && typeof rTarefa === 'object') {
    for (const campo of [rTarefa.ensino, rTarefa.aparte, rTarefa.apartes]) {
      if (Array.isArray(campo)) for (const x of campo) add(x)
      else if (campo) add(campo)
    }
  }
  return out
}

/** Marca discreta do balão cortado: o jogador vê onde interrompeu. */
export const MARCA_INTERROMPIDA = '<small class="cl-interrompida">(interrompida)</small>'

/** Texto do selo discreto exibido no cabeçalho quando o turno caiu no modo local por falta de conexão. */
export const TEXTO_MODO_OFFLINE = 'modo offline · conversa limitada'

/** Redação honesta do rodapé `.cl-status` por causa real da entrada no modo local. */
export const TEXTO_STATUS_LOCAL: Record<MotivoLocal, string> = {
  sessao: 'sessão expirada: recarregue a página para reconectar (modo local)',
  rede: 'sem conexão: conversa local (fica guardada)',
  servidor: 'servidor indisponível: modo local (conversa guardada)',
  provedor: 'modelo indisponível ou no limite agora: modo local',
}

/** Selo discreto no cabeçalho por causa real (só exibe "modo offline" quando o motivo é rede). */
export const TEXTO_SELO_LOCAL: Record<MotivoLocal, string> = {
  sessao: 'sessão expirada · modo local',
  rede: TEXTO_MODO_OFFLINE,
  servidor: 'servidor indisponível · modo local',
  provedor: 'modelo indisponível · modo local',
}

/** Lê a causa real da entrada no modo local a partir de `metricas`. */
export function motivoLocalDe(metricas: ResultadoTurno['metricas']): MotivoLocal | null {
  if (metricas.origem !== 'local') return null
  const m = (metricas as MetricasComMotivo).motivoLocal
  if (m === 'sessao' || m === 'rede' || m === 'servidor' || m === 'provedor') return m
  return 'provedor'
}

/** Lê o detalhe técnico curto da entrada no modo local (ex.: `redirect-sessao`, `timeout`, `http-503`, `teto-diario`). */
export function detalheLocalDe(metricas: ResultadoTurno['metricas']): string {
  const d = (metricas as MetricasComMotivo).detalheLocal
  return typeof d === 'string' ? d : ''
}

/** Texto honesto de rodapé para a causa real do modo local. */
export function textoStatusLocal(motivo: MotivoLocal): string {
  return TEXTO_STATUS_LOCAL[motivo]
}

/** Selo discreto de modo local no cabeçalho da conversa. Função pura. */
export function renderAvisoOfflineHtml(offline: boolean, motivo?: MotivoLocal): string {
  const texto = offline ? (motivo ? TEXTO_SELO_LOCAL[motivo] : TEXTO_MODO_OFFLINE) : ''
  const attrMotivo = offline && motivo ? ` data-motivo-local="${motivo}"` : ''
  return `<span class="cl-offline" role="status" aria-live="polite"${attrMotivo}${offline ? '' : ' hidden'}>${texto}</span>`
}

/** Mostra o selo discreto quando `origem === 'local'` (com o texto honesto do motivo) e oculta ao voltar para `'api'`. */
export function atualizarAvisoOffline(
  el: (Pick<HTMLElement, 'hidden' | 'textContent'> & { dataset?: Record<string, string | undefined> }) | null,
  origem: 'api' | 'local',
  motivo?: MotivoLocal,
): boolean {
  const local = origem === 'local'
  if (el) {
    el.hidden = !local
    el.textContent = local ? (motivo ? TEXTO_SELO_LOCAL[motivo] : TEXTO_MODO_OFFLINE) : ''
    if (el.dataset) {
      el.dataset.origem = origem
      if (local && motivo) el.dataset.motivoLocal = motivo
      else delete el.dataset.motivoLocal
    }
  }
  return local
}

/** Atualiza texto e atributos `data-origem` / `data-motivo-local` do rodapé `.cl-status`. */
export function atualizarStatusTurno(
  el: (Pick<HTMLElement, 'textContent'> & { dataset?: Record<string, string | undefined> }) | null,
  origem: 'api' | 'local',
  motivo: MotivoLocal | null,
  acao?: RespostaNpc['acao'],
): void {
  if (!el) return
  if (el.dataset) el.dataset.origem = origem
  if (origem === 'local') {
    const m = motivo ?? 'provedor'
    if (el.dataset) el.dataset.motivoLocal = m
    el.textContent = textoStatusLocal(m)
    return
  }
  if (el.dataset) delete el.dataset.motivoLocal
  el.textContent = acao === 'despedir' ? 'a conversa terminou (pode continuar se quiser)' : ''
}

const FALAS_OCUPADO_SET = new Set(Object.values(FALAS_OCUPADO).flat().map(f => f.orig))

/** Diz se um turno com entrada do jogador caiu em limite do modo local (sem resposta real do modelo). */
export function ehLimiteLocal(r: ResultadoTurno, entrada: string): boolean {
  if (!entrada.trim() || r.metricas.origem !== 'local') return false
  const rp = r.resposta as RespostaNpc & { limiteLocal?: boolean }
  const m = r.metricas as MetricasComMotivo
  if (rp.limiteLocal === true || m.limiteLocal === true) return true
  if (rp.entendeu === false) return true
  const sentido = (rp.sentido ?? '').toLowerCase()
  if (
    sentido.includes('modo local não entende')
    || sentido.includes('limite')
    || sentido.includes('sem modelo')
    || sentido === 'escreveu em português'
  ) return true
  return rp.fala.length > 0 && rp.fala.every(f => FALAS_OCUPADO_SET.has(f.orig))
}

/** Controle explícito e tocável (>= 44 px, >= 14 px) para retomar ou editar uma pergunta preservada em limite local. */
export function renderControleRetomarHtml(pergunta: string, motivo: MotivoLocal): string {
  const aviso = motivo === 'sessao'
    ? 'Sua pergunta foi guardada. Recarregue a página ou tente novamente quando reconectar.'
    : motivo === 'rede'
      ? 'Sem conexão no momento. Sua pergunta ficou guardada para retomar assim que a rede voltar.'
      : motivo === 'servidor'
        ? 'O servidor não respondeu agora. Sua pergunta ficou guardada para retomar sem repetir.'
        : 'O morador não pôde responder livremente agora. Sua pergunta ficou guardada.'
  return `<div class="cl-retomar" data-motivo-local="${motivo}" data-pergunta-preservada="${esc(pergunta)}">
        <p class="cl-retomar-texto">${esc(aviso)}</p>
        <p class="cl-retomar-pergunta">“${esc(pergunta)}”</p>
        <div class="cl-retomar-acoes">
          <button type="button" class="cl-retomar-btn alvo-toque" data-acao-pendente="retomar">↻ Tentar novamente</button>
          <button type="button" class="cl-editar-btn alvo-toque" data-acao-pendente="editar">✎ Editar pergunta</button>
        </div>
      </div>`
}

/** Compatibilidade com servidor anterior: a mesma régua contextual do motor, inclusive nos seis idiomas. */
export function sugestoesParaExibir(ficha: Ficha, r: ResultadoTurno, entrada: string, itens: readonly ItemCurriculo[] = []): Fala[] {
  return sugestoesContextuais({
    ficha, itens, entrada, assunto: r.resposta.assunto, ultimasFalas: r.resposta.fala,
    existentes: r.resposta.sugestoes, abrir: !entrada.trim(),
  })
}

/** Rota jogável direta: `?cidade=freiburg&nivel=A1&conversa=lena&voz=1&teste=1` ou `&tarefa=<id>`. Devolve null se o morador não tem ficha. */
export function rotaConversaDaUrl(
  busca: URLSearchParams,
  fichas: Record<string, unknown> | undefined,
  tarefas?: readonly InstanciaTarefa[],
): { npc: string; nivel: Level; voz: boolean; teste: boolean; tarefa?: string } | null {
  if (!fichas) return null
  const n = busca.get('nivel')
  const nivel = LEVELS.find(x => x === n) ?? 'A1'
  const tarefaParam = busca.get('tarefa')?.trim() || ''
  const npcParam = busca.get('conversa')
  if (npcParam && Object.prototype.hasOwnProperty.call(fichas, npcParam)) {
    return { npc: npcParam, nivel, voz: busca.get('voz') === '1', teste: busca.get('teste') === '1', ...(tarefaParam ? { tarefa: tarefaParam } : {}) }
  }
  if (tarefaParam && tarefas?.length) {
    const inst = tarefas.find(t => t.id === tarefaParam)
    if (inst && Object.prototype.hasOwnProperty.call(fichas, inst.ganchoNpc)) {
      return { npc: inst.ganchoNpc, nivel, voz: busca.get('voz') === '1', teste: busca.get('teste') === '1', tarefa: inst.id }
    }
  }
  return null
}

/** Ligação da conversa livre com o motor determinístico de conhecimento (sem rede, sem modelo). */
export interface ConsultaCidade {
  /** perfil exibido (nome, jeito, ofício, limites) */
  perfil: Pick<NpcAskView, 'npcName' | 'npcTone' | 'npcProfession' | 'npcLimits'>
  sugestoes(): readonly SuggestedQuestion[]
  perguntar(q: string): NpcAnswer
  irPara?(alvo: NavigateTarget): void
  abrirGuia?(q: string): void
  destacar?(h: GuideHighlight, opts: GuideHighlightOpts): void
}

/** Barra única de resposta na base: ajuda (💡), campo de texto, 🌐 Traduzir, 🎤 (idioma da cidade ou PT) e enviar (➤). Função pura. */
export function renderClFormHtml(lang: string, voz: { suportado: boolean; idioma: IdiomaVoz } = { suportado: true, idioma: 'alvo' }): string {
  return `<form class="cl-form"><button type="button" class="cl-ajuda-btn alvo-toque" aria-expanded="false" aria-label="Ajuda para responder" title="Ajuda para responder">${ic('ideia')}</button><input class="alvo-toque" name="t" autocomplete="off" maxlength="300" placeholder="${placeholderDe(lang)}" lang="${esc(lang)}"${rtlAttr(lang)}>
        ${renderBotaoTraduzirHtml()}
        ${renderVozHtml({ prefixo: 'cl', lang, idioma: voz.idioma, suportado: voz.suportado })}
        <button type="submit" class="alvo-toque" aria-label="enviar">${ic('enviar')}</button></form>`
}

/** Bloco retrátil "💬 Perguntar sobre a cidade" (mesma UI do diálogo clássico). Função pura. */
export function renderPerguntarCidadeHtml(view: NpcAskView, aberto = false): string {
  return `<details class="cl-perguntar"${aberto ? ' open' : ''}>
        <summary class="alvo-toque">${ic('conversa')} Perguntar sobre a cidade</summary>
        <div class="cl-perguntar-corpo">${renderNpcAskHtml(view)}</div>
      </details>`
}

/** Chips de resposta sugerida (até 3): 1 toque envia direto como apoio (nunca domínio). Função pura. */
export function renderSugestoesHtml(sugestoes: readonly Fala[], c: Camadas, lang: string): string {
  return sugestoes.slice(0, 3).map((s, i) =>
    `<button type="button" class="cl-sugestao alvo-toque" data-s="${i}">${renderFala(s, { orig: true, rom: c.rom && temRomanizacao(lang), pt: true }, lang)}</button>`,
  ).join('')
}

const novoTurno = () => `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
const normalizarComparacao = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()

export function renderFala(f: Fala, c: Camadas, lang: string, lexicon?: readonly Word[]): string {
  const origHtml = lexicon?.length
    ? renderVocabText(f.orig, lexicon, { context: f.orig, contextPt: f.pt })
    : esc(f.orig)
  return `<span class="cl-orig" lang="${esc(lang)}"${rtlAttr(lang)}${c.orig ? '' : ' hidden'}>${origHtml}</span>`
    + (f.rom ? `<span class="cl-rom"${c.rom ? '' : ' hidden'}>${esc(f.rom)}</span>` : '')
    + `<span class="cl-pt"${c.pt ? '' : ' hidden'}>${esc(f.pt)}</span>`
}

/** Camadas que começam visíveis: A1 vê tudo; A2+ só o original (o resto a um toque). */
export const camadasPadrao = (nivel: Level): Camadas => (nivel === 'A1' ? { orig: true, rom: true, pt: true } : { orig: true, rom: false, pt: false })

/** Rótulos e voz por idioma. Alfabeto latino (de, fr, en) não tem camada de romanização. */
const ROTULO_ORIG: Record<string, string> = { ja: 'あ', zh: '汉', arz: 'ع', ar: 'ع', de: 'DE', fr: 'FR', en: 'EN' }
const ROMANIZACAO_UI: Record<string, string> = { ja: 'romaji', zh: 'pinyin' }
const PLACEHOLDER: Record<string, string> = { ja: 'japonês, romaji', zh: 'mandarim, pinyin', arz: 'árabe egípcio, transliteração', ar: 'árabe, transliteração', de: 'alemão', fr: 'francês', en: 'inglês' }
const VOZ: Record<string, string> = { ja: 'ja-JP', zh: 'zh-CN', arz: 'ar-EG', ar: 'ar-SA', de: 'de-DE', fr: 'fr-FR', en: 'en-IE' }
export const temRomanizacao = (lang: string) => !ehLatino(lang)
export const vozDe = (lang: string) => VOZ[lang] ?? 'ar-EG'
export const placeholderDe = (lang: string) => `Escreva em ${PLACEHOLDER[lang] ?? 'outro idioma'} ou português…`

export type MotivoFallbackTransporte = 'sem-rede' | 'timeout' | 'erro-http' | 'conta-indisponivel'

const resultadoFallbackAula = (turno: string): ResultadoTurno => ({
  turno,
  resposta: {
    fala: [], sentido: '', entendeu: false, reformulacao: [], ensino: [], correcao: [],
    sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [],
    assunto: '', acao: 'nenhuma', item: '',
  },
  evidencias: [],
  venda: null,
  metricas: { modelo: 'local', latenciaMs: 0, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'local' },
  erros: { novos: [], acertou: [] },
  repetido: false,
})

/** Transporte real da tela, separado do DOM para o teste HTTP ponta a ponta. */
type CorpoTurno = { resultado?: ResultadoTurno; voz?: VozDoTurno; status?: number }

/**
 * Lê a resposta do turno. Em linhas (application/x-ndjson): a primeira traz a fala do morador assim que o modelo a
 * escreveu (`{parcial: {fala}}`) e vai para `aoParcial`; a última é o resultado completo. Senão, JSON único.
 */
export async function lerCorpoTurno(r: Response, aoParcial?: (fala: Fala[]) => void): Promise<CorpoTurno | null> {
  const tipo = r.headers?.get?.('content-type') ?? ''
  if (!/ndjson/i.test(tipo)) return await r.json().catch(() => null) as CorpoTurno | null
  let final: CorpoTurno | null = null
  const linha = (txt: string) => {
    const t = txt.trim()
    if (!t) return
    let o: unknown
    try { o = JSON.parse(t) } catch { return }
    if (!o || typeof o !== 'object') return
    const p = (o as { parcial?: { fala?: unknown } }).parcial
    if (p) {
      if (Array.isArray(p.fala) && p.fala.length) { try { aoParcial?.(p.fala as Fala[]) } catch { /* só exibição */ } }
      return
    }
    final = o as CorpoTurno
  }
  try {
    const corpo = r.body
    if (corpo && typeof corpo.getReader === 'function' && typeof TextDecoder !== 'undefined') {
      const leitor = corpo.getReader()
      const dec = new TextDecoder()
      let buf = ''
      for (;;) {
        const { value, done } = await leitor.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        let i: number
        while ((i = buf.indexOf('\n')) >= 0) { linha(buf.slice(0, i)); buf = buf.slice(i + 1) }
      }
      linha(buf + dec.decode())
    } else {
      for (const l of (await r.text()).split('\n')) linha(l)
    }
  } catch { return final }
  const fim = final as CorpoTurno | null
  if (fim && typeof fim.status === 'number' && fim.status >= 400) return null
  return fim
}

export function criarTransporteTurno(
  d: Pick<DepsConversaLivre, 'conta' | 'fichas' | 'percurso' | 'itens' | 'tarefas'>,
  f: typeof fetch,
  opts: { apiBase?: string; semRede?: () => boolean } = {},
) {
  const conta = d.conta
  const api = (opts.apiBase ?? '/jogo/api').replace(/\/+$/, '')
  const semRede = opts.semRede ?? (() => false)
  /** Turno com a voz que o servidor preparou (`voz`) e cancelamento (`sinal`); abortado = null (sem cair no local). */
  async function turnoCompleto(ped: PedidoTurnoVoz, sinal?: AbortSignal): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno; falhaTransporte?: MotivoFallbackTransporte }>
  async function turnoCompleto(ped: PedidoTurnoVoz, sinal: AbortSignal | undefined, abortavel: true, aoParcial?: (fala: Fala[]) => void): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno; falhaTransporte?: MotivoFallbackTransporte } | null>
  async function turnoCompleto(ped: PedidoTurnoVoz, sinal?: AbortSignal, _abortavel?: true, aoParcial?: (fala: Fala[]) => void): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno; falhaTransporte?: MotivoFallbackTransporte } | null> {
    let motivoLocal: MotivoLocal = 'rede'
    let detalheLocal = 'sem-resposta'
    let motivoFalha: MotivoFallbackTransporte | undefined

    const tentarServidor = async (): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno; falhaTransporte?: MotivoFallbackTransporte } | null> => {
      if (semRede()) {
        motivoLocal = 'rede'
        detalheLocal = 'sem-rede'
        motivoFalha = 'sem-rede'
        return null
      }
      // Houve turno sem rede: antes do próximo, a memória do morador feita aqui sobe para a conta.
      if (!conta.contaId() || conta.temPartidaParaSubir() || conta.erroSinc()) {
        const conectou = await conta.conectar()
        if (sinal?.aborted) return null
        if (!conectou) {
          motivoFalha = 'conta-indisponivel'
          const falhaConta = conta.ultimaFalha?.()
          if (falhaConta) {
            motivoLocal = falhaConta.motivo
            detalheLocal = falhaConta.detalhe
          } else if (conta.erroSinc()) {
            motivoLocal = 'sessao'
            detalheLocal = 'conflito-conta'
          } else {
            motivoLocal = 'rede'
            detalheLocal = 'conta-indisponivel'
          }
          return null
        }
      }
      if (sinal?.aborted) return null
      // Mesmo id de turno em nova tentativa: o servidor devolve o mesmo resultado (um só registro).
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        if (sinal?.aborted) return null
        const headers: Record<string, string> = { 'content-type': 'application/json' }
        if (conta.contaId()) headers['x-jogo-conta'] = conta.contaId()
        if (aoParcial) headers['x-jogo-parcial'] = '1'
        let r: Response
        try {
          r = await f(`${api}/conversa/turno`, {
            method: 'POST', credentials: 'same-origin', headers, redirect: 'manual',
            body: JSON.stringify(ped), ...(sinal ? { signal: sinal } : {}),
          })
        } catch (err) {
          if (sinal?.aborted) return null
          const msg = err instanceof Error ? err.message : String(err ?? '')
          motivoLocal = 'rede'
          detalheLocal = semRede() || msg === 'sem rede'
            ? 'sem-rede'
            : /tempo esgotado|timeout/i.test(msg)
              ? 'timeout'
              : 'erro-transporte'
          motivoFalha = detalheLocal === 'timeout' ? 'timeout' : 'sem-rede'
          if (detalheLocal === 'sem-rede' || detalheLocal === 'timeout') break
          continue
        }
        if (sinal?.aborted) return null
        if (ehRedirectResposta(r)) {
          motivoLocal = 'sessao'
          detalheLocal = r.type === 'opaqueredirect' ? 'redirect-sessao' : `http-${r.status}`
          motivoFalha = 'erro-http'
          break
        }
        if (r.status === 401) {
          motivoLocal = 'sessao'
          detalheLocal = 'http-401'
          const reconectou = await conta.conectar()
          if (sinal?.aborted) return null
          if (!reconectou) {
            motivoFalha = 'conta-indisponivel'
            const falhaConta = conta.ultimaFalha?.()
            if (falhaConta) {
              motivoLocal = falhaConta.motivo
              detalheLocal = falhaConta.detalhe
            }
            break
          }
          continue
        }
        if (r.status === 403 || r.status === 409) {
          motivoLocal = 'sessao'
          detalheLocal = `http-${r.status}`
          motivoFalha = 'erro-http'
          break
        }
        if (r.ok) {
          const b = await lerCorpoTurno(r, aoParcial)
          if (sinal?.aborted) return null
          if (!b?.resultado?.resposta || !b.resultado.metricas) {
            motivoLocal = 'servidor'
            detalheLocal = 'resposta-invalida'
            motivoFalha = 'erro-http'
            break
          }
          if (b.resultado.metricas.origem === 'local') {
            const m = b.resultado.metricas as MetricasComMotivo
            if (!m.motivoLocal) m.motivoLocal = 'provedor'
            if (!m.detalheLocal) m.detalheLocal = 'modelo-indisponivel'
            // Em cena-aula, se o servidor respondeu no modo local (API falhou ou teto diário esgotado), não espelha
            // evidência descartada: a tela fecha a conversa livre e volta para a árvore roteirizada.
            if (ped.pautaId) {
              return { resultado: b.resultado, ...(b.voz ? { voz: b.voz } : {}) }
            }
          }
          // A conta já guardou o turno; o aparelho atualiza o espelho (índice e livro) para o Caderno ver na hora.
          // O primeiro HTTP pode ter chegado à conta e perdido a resposta. O espelho deduplica por evidência.
          conta.espelhar(b.resultado.evidencias)
          return { resultado: b.resultado, ...(b.voz ? { voz: b.voz } : {}) }
        }
        const falha = classificarFalhaHttp(r)
        motivoLocal = falha.motivo
        detalheLocal = falha.detalhe
        motivoFalha = 'erro-http'
        if (r.status === 429 || (r.status >= 400 && r.status < 500)) break
      }
      return null
    }

    try {
      const doServidor = await tentarServidor()
      if (doServidor) return doServidor
    } catch (err) {
      if (sinal?.aborted) return null
      const msg = err instanceof Error ? err.message : String(err ?? '')
      motivoLocal = 'rede'
      detalheLocal = /tempo esgotado|timeout/i.test(msg) ? 'timeout' : semRede() || msg === 'sem rede' ? 'sem-rede' : 'erro-transporte'
      motivoFalha = detalheLocal === 'timeout' ? 'timeout' : 'sem-rede'
    }
    if (sinal?.aborted) return null
    // Em cena-aula, sem rede/timeout/erro HTTP aciona a rede de segurança (árvore roteirizada) sem poluir a partida local.
    if (ped.pautaId) {
      return { resultado: resultadoFallbackAula(ped.turno), falhaTransporte: motivoFalha ?? 'erro-http' }
    }
    // Sem servidor: conversa local na partida do aparelho; as evidências entram na fila de envio e as relações
    // se juntam à conta na próxima conexão.
    conta.inicioTurnoLocal()
    try {
      const pedLocal = prepararPedidoTarefa(ped, d.tarefas?.instancias() ?? [])
      const res = await processarTurno(conta.partida(), pedLocal, { fichas: d.fichas, percurso: d.percurso, itens: d.itens, agora: Date.now(), modelo: async () => null, motivoLocal, detalheLocal })
      conta.enfileirar(res.evidencias)
      conta.salvar()
      return { resultado: res }
    } finally { conta.fimTurnoLocal() }
  }
  return turnoCompleto
}

export function respostaVoz(res: ResultadoTurno, voz?: VozDoTurno): RespostaVoz<ResultadoTurno> {
  return { turno: res.turno, falas: res.resposta.fala.map(x => x.orig), voz,
    origemModelo: res.metricas.origem === 'local' ? 'local' : res.metricas.modelo,
    latenciaServidorMs: res.metricas.latenciaMs, dados: res }
}

/** Mesmo adaptador de PedidoTurno usado pela sessão real e pelo E2E sem navegador. */
export function criarEnvioVoz(
  pedido: (entrada: string, falado: boolean, turno: string) => PedidoTurnoVoz,
  transporte: ReturnType<typeof criarTransporteTurno>,
) {
  return async (entrada: string, o: OpcoesEnvio) => {
    const ped: PedidoTurnoVoz = { ...pedido(entrada, o.canal === 'fala', o.turno), modoVoz: true, ...(o.interrompeu ? { interrompeu: o.interrompeu } : {}) }
    const x = await transporte(ped, o.sinal, true)
    return x ? respostaVoz(x.resultado, x.voz) : null
  }
}

export function criarConversaLivre(d: DepsConversaLivre) {
  // Em modo privado/sem armazenamento o motor continua jogável nesta sessão.
  const st = d.armazenamento ?? (() => {
    try { return localStorage } catch { return { getItem: () => null, setItem: () => {} } }
  })()
  const API = (d.apiBase ?? lerAmbienteApp().apiBase).replace(/\/+$/, '')
  const timeoutMs = d.timeoutMs ?? TIMEOUT_CONVERSA_MS
  // Short-circuit offline só com o fetch do navegador: testes que injetam `d.fetch` seguem como antes.
  const semRede = d.semRede ?? (() => !d.fetch && typeof navigator !== 'undefined' && navigator.onLine === false)
  const fetchBase = d.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
  /** fetch com tempo máximo: aborta e rejeita, quem chama cai no modo local. Propaga abort externo. */
  const f: typeof fetch = (url, init) => {
    if (semRede()) return Promise.reject(new Error('sem rede'))
    if (!(timeoutMs > 0) || typeof AbortController === 'undefined') return fetchBase(url, init)
    const ctl = new AbortController()
    const ext = init?.signal
    const onExt = () => ctl.abort()
    if (ext) {
      if (ext.aborted) ctl.abort()
      else ext.addEventListener('abort', onExt, { once: true })
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    let estourou = false
    const limite = new Promise<never>((_, rej) => {
      timer = setTimeout(() => { estourou = true; ctl.abort(); rej(new Error('tempo esgotado')) }, timeoutMs)
    })
    return Promise.race([
      fetchBase(url, { ...init, signal: ctl.signal }).catch(err => {
        if (estourou) throw new Error('tempo esgotado')
        throw err
      }),
      limite,
    ]).finally(() => {
      clearTimeout(timer)
      ext?.removeEventListener('abort', onExt)
    })
  }
  /** fetch para voz contínua (streaming TTS/STT/Opus): sem teto curto, respeita semRede e o AbortSignal da sessão. */
  const fVoz: typeof fetch = (url, init) => (semRede() ? Promise.reject(new Error('sem rede')) : fetchBase(url, init))
  const ponte = d.ponteDados
  const gravar = (chave: typeof CHAVE_CAMADAS | typeof CHAVE_CONTINUA | typeof CHAVE_VOZ, valor: string) =>
    (ponte === undefined ? gravarDadoLocal(st, chave, valor) : gravarDadoLocal(st, chave, valor, ponte))
  const conta = d.conta
  const lerCamadasSalvas = () => { try { const raw = st.getItem(CHAVE_CAMADAS); return valorValido(CHAVE_CAMADAS, raw) ? JSON.parse(raw) as Camadas : null } catch { return null } }
  let camadas: Camadas = lerCamadasSalvas() ?? camadasPadrao(d.nivel())

  /** Liga o aparelho à conta: manda o que foi feito sem rede e recebe o espelho da conta. */
  const conectar = () => conta.conectar()

  const turnoCompleto = criarTransporteTurno(d, f, { apiBase: API, semRede })
  const transporteVoz = criarTransporteTurno(d, fVoz, { apiBase: API, semRede })
  const turno = async (ped: PedidoTurno): Promise<ResultadoTurno> => (await turnoCompleto(ped)).resultado

  /** O mesmo controlador usado pelo chat montado e pelo aceite sem navegador. */
  function criarAjudas(opcoes: Omit<DepsAjudas, 'pedir' | 'registro' | 'nivel' | 'itensDaForma'>) {
    const cliente = criarClienteAssistente({ fetch: f, api: API })
    return criarAjudasConversa({
      ...opcoes, nivel: d.nivel, itensDaForma: texto => acharItens(opcoes.ficha.lang, d.itens, texto),
      pedir: p => cliente.pedir(p), registro: registradorAjudas(conta),
    })
  }

  let el: HTMLElement | null = null
  let aberta = false
  const fabricaVoz = d.fabricaVoz === undefined ? fabricaDoNavegador() : d.fabricaVoz
  const vozEstado: { idioma: IdiomaVoz } = { idioma: 'alvo' }
  const vozCidade: { idioma: IdiomaVoz } = { idioma: 'alvo' }

  function montar(ficha: Ficha) {
    el?.remove()
    el = document.createElement('section')
    el.id = 'conversaLivre'
    el.className = 'cl'
    el.dataset.subpainel = 'nenhum'
    el.setAttribute('role', 'dialog')
    el.setAttribute('aria-label', `Conversa com ${ficha.nome}`)
    el.innerHTML = `<header><b>${esc(ficha.nome)}</b>
        ${renderAvisoOfflineHtml(false)}
        <div class="cl-camadas" role="group" aria-label="mostrar">
          <button type="button" class="alvo-toque" data-cam="orig" aria-pressed="${camadas.orig}">${ROTULO_ORIG[ficha.lang] ?? 'あ'} original</button>
          ${temRomanizacao(ficha.lang) ? `<button type="button" class="alvo-toque" data-cam="rom" aria-pressed="${camadas.rom}">Aa ${ROMANIZACAO_UI[ficha.lang] ?? 'romanização'}</button>` : ''}
          <button type="button" class="alvo-toque" data-cam="pt" aria-pressed="${camadas.pt}">PT tradução</button>
        </div>
        <button type="button" class="cl-teste-btn alvo-toque" aria-label="Teste da voz: tempos por turno e amostras" aria-pressed="false">⏱️ Teste</button>
        ${d.voz && fabricaVoz ? `<button type="button" class="cl-continua alvo-toque" aria-pressed="false" aria-label="Conversa contínua: quando o morador termina de falar, o microfone abre sozinho" title="Conversa contínua: quando o morador termina de falar, o microfone abre sozinho">${ic('fones')}</button>` : ''}
        <button type="button" class="cl-caderno-btn alvo-toque" aria-expanded="false" aria-label="Caderno: o que aprendi, viagem e prova, outro aparelho">${ic('caderno')}</button>
        <button type="button" class="cl-expandir alvo-toque" aria-expanded="false" aria-label="Expandir conversa para tela cheia" title="Expandir conversa para tela cheia">▲</button>
        <button type="button" class="cl-fechar alvo-toque" aria-label="Sair da conversa (Esc)">✕</button></header>
      <div class="cl-caderno" data-subpainel="caderno" hidden></div>
      <div class="cl-teste" hidden></div>
      <div class="cl-cidade" data-subpainel="cidade" hidden></div>
      <div class="cl-voz-slot"></div>
      <div class="cl-aula-barra" hidden></div>
      <div class="cl-tarefa" hidden></div>
      <div class="cl-falas" aria-live="polite"></div>
      <div class="cl-chips" role="group" aria-label="Respostas sugeridas" hidden></div>
      <div class="cl-painel-ajuda" data-subpainel="ajuda" hidden></div>
      <div class="cl-ajudas" hidden></div>
      ${renderClFormHtml(ficha.lang, { suportado: Boolean(fabricaVoz), idioma: vozEstado.idioma })}
      <p class="cl-status" role="status"></p>`
    document.body.append(el)
    return el
  }

  let fecharAtual: (() => void) | null = null
  let sessaoAtual: VozSessao<ResultadoTurno> | null = null
  const prefVoz = (() => { try { const raw = st.getItem(CHAVE_VOZ); return valorValido(CHAVE_VOZ, raw) ? JSON.parse(raw) as { perfil?: PerfilAudio; pausa?: number } : null } catch { return null } })() ?? {}
  let perfilVoz: PerfilAudio = prefVoz.perfil === 'fone' ? 'fone' : 'alto-falante'
  let pausaVoz: number = PAUSAS_APRENDIZ.includes(prefVoz.pausa as 1500) ? prefVoz.pausa as number : 1500
  const telemetria = criarTelemetria()
  const vozesCache = new Map<string, VozesNpc[] | null>()
  const temWebAudio = typeof window !== 'undefined' && Boolean((window as unknown as { AudioContext?: unknown; webkitAudioContext?: unknown }).AudioContext ?? (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext) && Boolean(typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia)

  async function abrir(npc: string, opcoes: OpcoesAbrir = {}) {
    const ficha = d.fichas[npc]
    if (!ficha || aberta) return false
    aberta = true
    camadas = lerCamadasSalvas() ?? camadas
    void conectar()
    const raiz = montar(ficha)
    const falas = raiz.querySelector('.cl-falas') as HTMLElement
    const status = raiz.querySelector('.cl-status') as HTMLElement
    const offlineEl = raiz.querySelector<HTMLElement>('.cl-offline')
    const formEl = raiz.querySelector<HTMLFormElement>('form.cl-form')!
    const input = formEl.querySelector('input') as HTMLInputElement
    const btnAjuda = formEl.querySelector<HTMLButtonElement>('.cl-ajuda-btn')!
    const btnCaderno = raiz.querySelector<HTMLButtonElement>('.cl-caderno-btn')!
    const btnExpandir = raiz.querySelector<HTMLButtonElement>('.cl-expandir')!
    const chipsEl = raiz.querySelector('.cl-chips') as HTMLElement
    const ajudaEl = raiz.querySelector('.cl-painel-ajuda') as HTMLElement
    const cidadeEl = raiz.querySelector('.cl-cidade') as HTMLElement
    const cadEl = raiz.querySelector('.cl-caderno') as HTMLElement
    const aulaEl = raiz.querySelector('.cl-aula-barra') as HTMLElement | null
    const pautaAtiva = () => d.pautaPara?.(ficha.id) ?? null
    let sugestoes: Fala[] = []
    let sugestoesVistasNoTurno = false
    let ensinoTarefaExposto: Fala[] = []
    let subpainel: SubpainelConversa = 'nenhum'
    let expandida = false
    let ocupado = false
    let abrindo = true
    const acTela = new AbortController()
    const vozSlot = raiz.querySelector('.cl-voz-slot') as HTMLElement
    const tarefaEl = raiz.querySelector('.cl-tarefa') as HTMLElement
    const testeEl = raiz.querySelector('.cl-teste') as HTMLElement
    const testeBtn = raiz.querySelector<HTMLButtonElement>('.cl-teste-btn')!
    let estadoVoz: EstadoVoz = 'parado'
    let amostra: HTMLAudioElement | null = null
    let msgTeste = ''
    const vozSuportada = Boolean(d.adaptadoresVoz) || temWebAudio
    /** Contexto das ajudas: a última fala do morador e o histórico curto desta conversa. */
    const conversaId = `c-${ficha.id}-${Date.now().toString(36)}`
    let ultimaFala: Fala | null = null
    const historico: { quem: 'jogador' | 'npc'; texto: string }[] = []
    let ultimaEntradaVoz = ''
    let ultimoCanalVoz: 'escrita' | 'fala' = 'fala'
    /** `confidence` do 🎤 no último turno falado da sessão de voz (a transcrição do servidor não traz). */
    let ultimaConfiancaVoz: number | undefined
    let vozFalaCtrl: EntradaVoz | null = null
    let vozCidadeCtrl: EntradaVoz | null = null

    interface PerguntaPendente {
      texto: string
      falado: boolean
      turnoAnterior: string
      blocoAviso: HTMLElement
      balaoJogador: HTMLElement | null
      falaAviso: string
      pedidoOriginal?: PedidoTurno
      porSugestao?: boolean
      confiancaFala?: number
    }
    let pendente: PerguntaPendente | null = null

    const limparPendente = () => {
      if (!pendente) return
      pendente.blocoAviso.querySelector('.cl-retomar')?.remove()
      pendente = null
    }

    const retirarFallbackLocalRecente = (texto: string, falaAviso: string) => {
      const mem = conta.partida().relacoes[`${ficha.cidade}:${ficha.id}`]
      if (!mem?.recentes?.length) return
      const n = mem.recentes.length
      if (
        n >= 2
        && mem.recentes[n - 1].quem === 'npc'
        && mem.recentes[n - 2].quem === 'jogador'
        && normalizarComparacao(mem.recentes[n - 2].texto) === normalizarComparacao(texto)
        && (!falaAviso || mem.recentes[n - 1].texto === falaAviso)
      ) {
        mem.recentes.splice(n - 2, 2)
        conta.salvar()
      }
    }

    const glossAtual = (): LevelTuning['gloss'] => d.gloss?.() ?? (d.nivel() === 'A1' ? 'sempre' : d.nivel() === 'A2' ? 'toque' : 'ajuda')

    const aplicarCamadas = () => {
      raiz.querySelectorAll<HTMLElement>('.cl-falas .cl-orig').forEach(e => { e.hidden = !camadas.orig })
      raiz.querySelectorAll<HTMLElement>('.cl-rom').forEach(e => { e.hidden = !camadas.rom })
      raiz.querySelectorAll<HTMLElement>('.cl-falas .cl-pt').forEach(e => { e.hidden = !camadas.pt })
      raiz.querySelectorAll<HTMLButtonElement>('[data-cam]').forEach(b => b.setAttribute('aria-pressed', String(camadas[b.dataset.cam as keyof Camadas])))
    }
    raiz.querySelectorAll<HTMLButtonElement>('[data-cam]').forEach(b => b.onclick = () => {
      const k = b.dataset.cam as keyof Camadas
      camadas = { ...camadas, [k]: !camadas[k] }
      if (!camadas.orig && !(camadas.rom && temRomanizacao(ficha.lang)) && !camadas.pt) camadas.orig = true
      gravar(CHAVE_CAMADAS, JSON.stringify(camadas))
      aplicarCamadas()
      desenharTarefa()
    })

    // Alternância folha de baixo ↔ tela cheia no celular (sem foco automático).
    btnExpandir.onclick = () => {
      expandida = !expandida
      raiz.classList.toggle('cl-expandida', expandida)
      btnExpandir.setAttribute('aria-expanded', String(expandida))
      btnExpandir.textContent = expandida ? '▼' : '▲'
      const rotulo = expandida ? 'Recolher conversa para folha de baixo' : 'Expandir conversa para tela cheia'
      btnExpandir.setAttribute('aria-label', rotulo)
      btnExpandir.title = rotulo
    }

    // Teclado virtual do celular (padrão src/ui/progresso.ts): acompanha visualViewport para manter o campo visível.
    const vv = typeof visualViewport === 'undefined' ? null : visualViewport
    const ajustarViewport = () => {
      if (!aberta || !el || !vv) return
      const altura = Math.round(vv.height)
      const fundo = typeof window === 'undefined' ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
      el.style.setProperty('--cl-altura', `${altura}px`)
      el.style.setProperty('--cl-topo', `${Math.round(vv.offsetTop)}px`)
      el.style.setProperty('--cl-fundo', `${fundo}px`)
      const ativo = typeof document === 'undefined' ? null : document.activeElement as HTMLElement | null
      if (ativo && el.contains(ativo)) ativo.scrollIntoView?.({ block: 'nearest' })
    }
    ajustarViewport()
    vv?.addEventListener('resize', ajustarViewport)
    vv?.addEventListener('scroll', ajustarViewport)
    // Voz do morador: o áudio de cada fala do turno vem do servidor (a mesma legenda, voz de nativo).
    const voz = d.voz
    const urlVoz = (turno: string, i: number) => `${API}/conversa/voz?cidade=${encodeURIComponent(ficha.cidade)}&npc=${encodeURIComponent(ficha.id)}&turno=${encodeURIComponent(turno)}&i=${i}`
    const ritmo = () => (d.nivel() === 'A1' ? 0.9 : 1)
    const continuaSalva = (() => { try { const raw = st.getItem(CHAVE_CONTINUA); return valorValido(CHAVE_CONTINUA, raw) && raw === '1' } catch { return false } })()
    let continua = continuaSalva
    const medida = (texto: string) => { const p = document.createElement('p'); p.className = 'cl-medida'; p.textContent = texto; falas.append(p); falas.scrollTop = falas.scrollHeight }
    /** Toca as falas pedidas do turno. `enviadoEm`: quando o jogador enviou (para medir do envio ao som). */
    const ouvir = (r: ResultadoTurno, indices: number[], enviadoEm?: number) => {
      if (!voz || r.metricas.origem === 'local') return
      void voz.falar(indices.map(i => urlVoz(r.turno, i)), {
        ritmo: ritmo(),
        aoComecar: m => {
          if (!d.medir) return
          medida(`⏱ modelo ${Math.round(r.metricas.latenciaMs)} ms · voz no servidor ${m.servidorMs ?? '?'} ms (${m.origem}) · áudio no aparelho ${Math.round(m.recebidoMs)} ms · tocando ${Math.round(m.tocandoMs)} ms depois do texto${enviadoEm !== undefined ? ` · do envio ao som ${Math.round(performance.now() - enviadoEm)} ms` : ''}`)
        },
        aoAcabar: inteira => {
          const aviso = avisoSemVoz(voz.indisponivel())
          if (aviso && !status.textContent) status.textContent = aviso
          // Conversa contínua: quando o morador termina de falar, o microfone abre sozinho (nunca concorre com sessao de voz).
          if (inteira && continua && aberta && !ocupado && !sessao?.ativa() && !ajudas.estado().painel && !ajudas.estado().tradutor.aberto) vozFalaCtrl?.iniciar()
        },
      })
    }

    // 💬 Perguntar sobre a cidade: base canônica (perguntas, limites, encaminhamentos), sem modelo nem rede
    const consulta = d.conhecimento?.(npc) ?? null
    let ultimaResposta: NpcAnswer | null = null

    const ligarSugestoes = (container: HTMLElement) => {
      container.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => {
        b.onclick = () => {
          const s = sugestoes[Number(b.dataset.s)]
          if (!s) return
          // 1 toque envia direto sem abrir teclado; entra sempre como apoio via `sugestoesMostradas`.
          void enviar(s.orig, { falado: false, sugestaoTocada: s })
        }
      })
    }

    const atualizarChips = () => {
      const papel = d.tarefas && tarefaParaNpc(d.tarefas.instancias(), d.tarefas.progresso(), ficha.id)
      const emTarefa = papel?.papel === 'obstaculo' && !papel.estado?.premioAplicado
      const mostrarA1 = subpainel === 'nenhum' && d.nivel() === 'A1' && sugestoes.length > 0
        && (!emTarefa || papel.estado?.oferecendoEscolha)
      if (!mostrarA1) {
        chipsEl.hidden = true
        chipsEl.innerHTML = ''
        return
      }
      sugestoesVistasNoTurno = true
      chipsEl.innerHTML = renderSugestoesHtml(sugestoes, camadas, ficha.lang)
      chipsEl.hidden = false
      ligarSugestoes(chipsEl)
    }

    const desenharAjuda = () => {
      sugestoesVistasNoTurno = true
      const sugHtml = renderSugestoesHtml(sugestoes, camadas, ficha.lang)
        || '<small class="cl-ajuda-vazio">Escreva do seu jeito, em português se quiser.</small>'
      ajudaEl.innerHTML = `<div class="cl-subpainel-topo">
          <strong>${ic('ideia')} Ajuda para responder</strong>
          <button type="button" class="cl-subpainel-fechar alvo-toque" aria-label="Fechar ajuda">✕</button>
        </div>
        <div class="cl-sugestoes">${sugHtml}</div>
        ${consulta ? `<button type="button" class="cl-abrir-cidade alvo-toque">${ic('conversa')} Perguntar sobre a cidade</button>` : ''}
        <div class="cl-ajuda-slot" data-slot="ajuda-718"></div>`
      ajudaEl.hidden = false
      ligarSugestoes(ajudaEl)
      ajudaEl.querySelector<HTMLButtonElement>('.cl-subpainel-fechar')!.onclick = () => definirSubpainel('nenhum')
      ajudaEl.querySelector<HTMLButtonElement>('.cl-abrir-cidade')?.addEventListener('click', () => definirSubpainel('cidade'))
    }

    const desenharCidade = () => {
      vozCidadeCtrl?.parar()
      vozCidadeCtrl = null
      if (!consulta) { definirSubpainel('nenhum'); return }
      const view: NpcAskView = {
        npcId: ficha.id, lang: ficha.lang, level: d.nivel(), ...consulta.perfil,
        query: ultimaResposta?.query ?? '', suggestions: consulta.sugestoes(), answer: ultimaResposta,
        voz: { suportado: Boolean(fabricaVoz), idioma: vozCidade.idioma },
      }
      cidadeEl.innerHTML = `<div class="cl-subpainel-topo">
          <strong>${ic('conversa')} Perguntar sobre a cidade</strong>
          <div class="cl-subpainel-acoes">
            <button type="button" class="cl-voltar-ajuda alvo-toque" aria-label="Voltar para ajuda" title="Voltar para ajuda">${ic('ideia')}</button>
            <button type="button" class="cl-subpainel-fechar alvo-toque" aria-label="Voltar à conversa">✕</button>
          </div>
        </div>
        <div class="cl-perguntar-corpo">${renderNpcAskHtml(view)}</div>`
      cidadeEl.hidden = false
      cidadeEl.querySelector<HTMLButtonElement>('.cl-voltar-ajuda')!.onclick = () => definirSubpainel('ajuda')
      cidadeEl.querySelector<HTMLButtonElement>('.cl-subpainel-fechar')!.onclick = () => definirSubpainel('nenhum')
      const perguntar = (q: string) => { if (!q.trim()) return; ultimaResposta = consulta.perguntar(q.trim()); desenharCidade() }
      cidadeEl.querySelectorAll<HTMLButtonElement>('[data-npc-suggest]').forEach(b => b.onclick = () => perguntar(b.dataset.npcSuggest ?? ''))
      const fAsk = cidadeEl.querySelector<HTMLFormElement>('form[data-npc-ask-form]')
      if (fAsk) fAsk.onsubmit = e => { e.preventDefault(); perguntar(fAsk.querySelector<HTMLInputElement>('input[name="query"]')?.value ?? '') }
      cidadeEl.querySelectorAll<HTMLButtonElement>('[data-npc-goto-npc], [data-npc-goto-place], [data-npc-goto-city]').forEach(b => b.onclick = () => {
        fechar()
        consulta.irPara?.({ npcId: b.dataset.npcGotoNpc, place: b.dataset.npcGotoPlace, city: b.dataset.npcGotoCity })
      })
      cidadeEl.querySelectorAll<HTMLButtonElement>('[data-npc-open-guide]').forEach(b => b.onclick = () => {
        const q = b.dataset.npcOpenGuide ?? ''
        fechar()
        consulta.abrirGuia?.(q)
      })
      cidadeEl.querySelectorAll<HTMLButtonElement>('[data-npc-highlight]').forEach(b => b.onclick = () => {
        const hl = highlightOf(ultimaResposta)
        if (hl) { fechar(); consulta.destacar?.(hl, { abrirMapa: hl.kind === 'mapa', andar: false }) }
      })
      if (fAsk) {
        const st2 = cidadeEl.querySelector<HTMLElement>('.npc-ask-voz-status')
        vozCidadeCtrl = ligarVozEm(fAsk, 'npc-ask', {
          fabrica: fabricaVoz, lang: () => ficha.lang, estado: vozCidade,
          pararAudio: () => { sessao?.encerrar(); vozFalaCtrl?.parar(); d.pararAudio?.(); voz?.parar(); tocador.parar(); pararAmostra() },
          aoTexto: perguntar,
          aoEstado: ouvindo => {
            if (!st2) return
            if (ouvindo) st2.textContent = '🎤 Ouvindo…'
            else if (st2.textContent === '🎤 Ouvindo…') st2.textContent = ''
          },
          aoErro: msg => { if (st2) st2.textContent = msg },
        })
      }
    }

    const desenharCaderno = () => {
      cadEl.innerHTML = `<div class="cl-subpainel-topo">
          <strong>${ic('caderno')} Caderno</strong>
          <button type="button" class="cl-subpainel-fechar alvo-toque" aria-label="Fechar caderno">✕</button>
        </div>
        ${htmlCaderno(ficha.lang)}`
      cadEl.hidden = false
      cadEl.querySelector<HTMLButtonElement>('.cl-subpainel-fechar')!.onclick = () => definirSubpainel('nenhum')
      const msg = cadEl.querySelector('.cl-ap-msg') as HTMLElement
      cadEl.querySelector<HTMLButtonElement>('.cl-ap-gerar')!.onclick = async () => {
        const c = await codigoParaOutroAparelho()
        msg.textContent = c ? `No outro aparelho, abra o 📒 e digite: ${c} (vale 10 min, uma vez)` : 'Sem conexão com o servidor agora.'
      }
      cadEl.querySelector('form')!.addEventListener('submit', async ev => {
        ev.preventDefault()
        const v = (cadEl.querySelector('input') as HTMLInputElement).value.trim().toUpperCase()
        msg.textContent = v && await vincular(v) ? 'Pronto: este aparelho agora é a mesma conta.' : 'Código inválido ou vencido.'
      })
    }

    /**
     * Controlador de sub-painel exclusivo: abrir qualquer sub-painel fecha imediatamente qualquer outro aberto
     * e garante que nunca existam dois campos de texto nem dois 🎤 abertos simultaneamente.
     */
    const definirSubpainel = (prox: SubpainelConversa) => {
      const alvo: SubpainelConversa = prox === 'cidade' && !consulta ? 'nenhum' : prox
      subpainel = alvo
      raiz.dataset.subpainel = alvo
      btnAjuda.setAttribute('aria-expanded', String(alvo === 'ajuda'))
      btnCaderno.setAttribute('aria-expanded', String(alvo === 'caderno'))
      if (alvo !== 'cidade') {
        vozCidadeCtrl?.parar()
        vozCidadeCtrl = null
        cidadeEl.hidden = true
        cidadeEl.innerHTML = ''
      }
      if (alvo !== 'caderno') {
        cadEl.hidden = true
        cadEl.innerHTML = ''
      }
      if (alvo !== 'ajuda') {
        ajudaEl.hidden = true
        ajudaEl.innerHTML = ''
      }
      // Sub-painéis com campo próprio ('cidade', 'caderno') ocultam a barra de conversa para manter só 1 campo e 1 🎤.
      const ocultarBarra = alvo === 'cidade' || alvo === 'caderno'
      if (ocultarBarra) vozFalaCtrl?.parar()
      formEl.hidden = ocultarBarra
      // As seis ajudas + ensaio (#744) vivem no sub-painel 'ajuda'; o 🌐 tradutor nunca divide a tela com outro sub-painel.
      const ea = ajudas.estado()
      if (alvo === 'ajuda' && !ea.painel) ajudas.alternarPainel()
      else if (alvo !== 'ajuda' && ea.painel) ajudas.fecharPainel()
      if (alvo !== 'nenhum' && ea.tradutor.aberto) ajudas.fecharTradutor()
      if (alvo === 'ajuda') desenharAjuda()
      else if (alvo === 'cidade') desenharCidade()
      else if (alvo === 'caderno') desenharCaderno()
      atualizarChips()
    }

    const ligarVocab = (bloco: HTMLElement) => {
      if (!d.onOpenVocab || !d.lexicon?.length) return
      bloco.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => {
        b.onclick = () => {
          const word = d.lexicon!.find(w => w.de === b.dataset.vocab)
          if (!word) return
          d.onOpenVocab!({
            word,
            lang: ficha.lang,
            gloss: glossAtual(),
            context: b.dataset.ctx || b.textContent || word.de,
            contextPt: b.dataset.ctxPt,
            hasAudio: false,
            fonte: 'dialogo',
            challengeId: `conversa:${ficha.id}`,
            anchorEl: b,
          })
        }
      })
    }
    /** Toca uma URL de áudio do servidor (amostras, roteirizado ou fallback 🔊 sem VozNpc). */
    const pararAmostra = () => {
      if (amostra) { amostra.pause(); amostra.removeAttribute('src'); amostra.load() }
      amostra = null
    }
    const tocarUrl = (url: string, seFalhar?: () => void) => {
      pararAmostra()
      voz?.parar()
      if (typeof Audio === 'undefined') { seFalhar?.(); return }
      const a = new Audio(url)
      amostra = a
      const falhou = () => {
        if (!aberta || el !== raiz || amostra !== a) return
        amostra = null
        seFalhar?.()
      }
      a.onerror = falhou
      void a.play().catch(falhou)
    }

    // Tarefas comunicativas das 5 fases (Gancho → Mentor → Fazer → Fechamento → Reencontro).
    let rotaMentor: RotaId = 'completa'
    let ensaiandoMentor = false
    let ocultarEnsaio = false
    let dicaFazer = ''
    let fechamentoRecenteId: string | null = null
    let reencontroCumpridoNesta = false
    const nomeDeNpc = (id: string) => d.fichas[id]?.nome ?? id
    const temAudioExpressao = (npcId: string, orig: string) => Boolean(d.tarefas?.temAudio?.(npcId, orig) || d.voz)

    const payloadTarefaAtual = (): TarefaTurno | undefined => {
      if (!d.tarefas) return undefined
      const prog = d.tarefas.progresso()
      const reenc = reencontroPendenteParaNpc(prog, ficha.cidade, ficha.id)
      const papelAtivo = tarefaParaNpc(d.tarefas.instancias(), prog, ficha.id)
      if (reenc && (!papelAtivo || papelAtivo.papel === 'comenta' || papelAtivo.estado?.premioAplicado)) {
        return {
          id: reenc.tarefaId,
          fase: 'reencontro',
          papel: 'reencontro',
          reencontro: {
            tarefaId: reenc.tarefaId,
            npc: reenc.npc,
            situacao: reenc.situacao,
            expressao: reenc.expressao,
            fala: reenc.fala,
          },
        }
      }
      if (!papelAtivo || papelAtivo.papel === 'comenta') return undefined
      const { instancia: inst, papel, estado } = papelAtivo
      const emPosProblema = papel === 'obstaculo' && estado?.fase === 'fechamento' && estado.subetapa === 'conversa_pos_problema' && !estado.premioAplicado
      const emVariacao = papel === 'obstaculo' && (estado?.subetapa === 'variacao' || estado?.etapaFazer === 'variacao') && !estado?.premioAplicado
      const fase: TarefaTurno['fase'] = papel === 'gancho'
        ? 'gancho'
        : papel === 'mentor'
          ? 'mentor'
          : emPosProblema
            ? 'fechamento'
            : 'fazer'
      const subetapa = emPosProblema ? 'conversa_pos_problema' as const : emVariacao ? 'variacao' as const : undefined
      return {
        id: inst.id,
        fase,
        ...(subetapa ? { subetapa } : {}),
        papel,
        ...(estado?.rotaUsada ? { rota: estado.rotaUsada } : {}),
        ...(estado && papel === 'obstaculo' ? { estado, etapaFazer: estado.etapaFazer, fechamentoEtapa: estado.fechamentoEtapa } : {}),
        ...(estado?.apontou && estado.etapaFazer === 'pedido' ? { apontou: true } : {}),
        objetivo: inst.objetivoObservavel,
        expressoes: inst.expressoes.map(e => e.fala.orig).slice(0, 10),
        ...(emVariacao && inst.variacao ? {
          variacao: {
            ...(inst.variacao.tipo ? { tipo: inst.variacao.tipo } : {}),
            descricaoPt: inst.variacao.descricaoPt,
            fala: inst.variacao.fala,
          },
        } : {}),
        ...(emPosProblema && inst.conversaPosProblema ? {
          conversaPosProblema: {
            ...(inst.conversaPosProblema.situacaoPt ? { situacaoPt: inst.conversaPosProblema.situacaoPt } : {}),
            abertura: inst.conversaPosProblema.abertura,
            ...(inst.conversaPosProblema.expressoesAlvo?.length ? { expressoesAlvo: inst.conversaPosProblema.expressoesAlvo } : {}),
          },
        } : {}),
      }
    }

    const anexarApartesTarefa = (destino: HTMLElement, apartes?: readonly AparteProfessor[], jaMostrados?: readonly (Fala & { nota?: string })[]) => {
      if (!apartes?.length) return
      const chaves = new Set((jaMostrados ?? []).map(x => `${x.orig.trim()}|${(x.nota ?? '').trim()}`))
      const novos = apartes.filter(x => !chaves.has(`${x.orig.trim()}|${x.nota.trim()}`))
      if (!novos.length) return
      const htmlEnsino = renderEnsinoHtml(novos, camadas, ficha.lang, d.lexicon?.length ? d.lexicon : undefined)
      if (!htmlEnsino) return
      const wrap = document.createElement('div')
      wrap.innerHTML = htmlEnsino
      for (const filho of [...wrap.children]) destino.append(filho)
    }

    const concluirEtapaTarefa = (
      inst: InstanciaTarefa,
      av: ReturnType<typeof avaliarTurnoFazer>,
      bloco?: HTMLElement,
      ensinosJaMostrados?: readonly (Fala & { nota?: string })[],
      falasJaMostradas: readonly Fala[] = [],
    ) => {
      const destino = bloco ?? falas
      const lex = d.lexicon?.length ? d.lexicon : undefined
      if (av.status === 'concluida' && av.conclusao) {
        d.tarefas?.concluir(av.conclusao)
        fechamentoRecenteId = inst.id
        dicaFazer = ''
        if (av.falaNpc && !falasJaMostradas.some(f => f.orig === av.falaNpc?.orig)) {
          const p = document.createElement('p')
          p.className = 'cl-balao'
          p.innerHTML = renderFala(av.falaNpc, camadas, ficha.lang, lex)
          destino.append(p)
        }
        anexarApartesTarefa(destino, av.ensino, ensinosJaMostrados)
        const ev = document.createElement('p')
        ev.className = 'cl-evento'
        ev.textContent = `✓ ${av.conclusao.premio.texto}`
        destino.append(ev)
        falas.scrollTop = falas.scrollHeight
        desenharTarefa()
        return
      }
      if (av.status === 'variacao' || av.status === 'troco' || av.status === 'conversa_pos_problema') {
        dicaFazer = av.dica ?? ''
        if (av.falaNpc && !falasJaMostradas.some(f => f.orig === av.falaNpc?.orig)) {
          const p = document.createElement('p')
          p.className = 'cl-balao'
          p.innerHTML = renderFala(av.falaNpc, camadas, ficha.lang, lex)
          destino.append(p)
        }
        anexarApartesTarefa(destino, av.ensino, ensinosJaMostrados)
        falas.scrollTop = falas.scrollHeight
        desenharTarefa()
        return
      }
      if (av.falaNpc && !falasJaMostradas.some(f => f.orig === av.falaNpc?.orig)) {
        const p = document.createElement('p')
        p.className = 'cl-balao'
        p.innerHTML = renderFala(av.falaNpc, camadas, ficha.lang, lex)
        destino.append(p)
      }
      if (av.dica) {
        dicaFazer = av.dica
        anexarApartesTarefa(destino, av.ensino, ensinosJaMostrados)
        desenharTarefa()
      }
    }

    const desenharTarefa = () => {
      if (!d.tarefas) { tarefaEl.hidden = true; tarefaEl.innerHTML = ''; return }
      const prog = d.tarefas.progresso()
      const insts = d.tarefas.instancias()
      const cTarefa = { orig: camadas.orig, rom: camadas.rom && temRomanizacao(ficha.lang), pt: camadas.pt }
      let html = ''
      let instAtiva: InstanciaTarefa | null = null

      if (fechamentoRecenteId) {
        const inst = insts.find(x => x.id === fechamentoRecenteId)
        const est = prog.porId[fechamentoRecenteId]
        if (inst && est?.fechamento) {
          instAtiva = inst
          html = renderFaseFechamentoHtml({
            instancia: inst,
            estado: est,
            camadas: cTarefa,
            reencontroNomes: inst.reencontro.map(r => nomeDeNpc(r.npc)),
          })
        }
      }

      if (!html) {
        const reenc = reencontroPendenteParaNpc(prog, ficha.cidade, ficha.id)
        const papelAtivo = tarefaParaNpc(insts, prog, ficha.id)
        if (reenc && (!papelAtivo || papelAtivo.papel === 'comenta' || papelAtivo.estado?.premioAplicado)) {
          // O mesmo morador pode conferir o troco na volta e trazer um reencontro.
          // Não esconda a consequência do pedido atrás da nova oportunidade.
          html = (papelAtivo?.papel === 'comenta'
            ? renderComentarioSemNotarHtml({ instancia: papelAtivo.instancia, camadas: cTarefa })
            : '') + renderFaseReencontroHtml({ reencontro: reenc, camadas: cTarefa, cumprido: reencontroCumpridoNesta })
        } else if (papelAtivo) {
          instAtiva = papelAtivo.instancia
          const { instancia: inst, papel, estado } = papelAtivo
          if (papel === 'comenta') {
            html = renderComentarioSemNotarHtml({ instancia: inst, camadas: cTarefa })
          } else if (papel === 'gancho') {
            html = renderFaseGanchoHtml({
              instancia: inst,
              estado,
              mentorNome: nomeDeNpc(inst.mentorNpc),
              obstaculoNome: nomeDeNpc(inst.obstaculoNpc),
              camadas: cTarefa,
              podeTrocarNpc: Boolean(d.tarefas.abrirNpc),
            })
          } else if (papel === 'mentor') {
            html = renderFaseMentorHtml({
              instancia: inst,
              estado,
              mentorNome: nomeDeNpc(inst.mentorNpc),
              obstaculoNome: nomeDeNpc(inst.obstaculoNpc),
              rotaAtiva: rotaMentor,
              ensaiando: ensaiandoMentor,
              ocultarEnsaio,
              camadas: cTarefa,
              temAudio: orig => temAudioExpressao(inst.mentorNpc, orig),
              podeTrocarNpc: Boolean(d.tarefas.abrirNpc),
            })
          } else if (papel === 'obstaculo') {
            if (estado?.fase === 'fechamento' && estado.subetapa === 'conversa_pos_problema' && !estado.premioAplicado && inst.conversaPosProblema) {
              html = renderFaseConversaPosProblemaHtml({
                instancia: inst,
                estado,
                dica: dicaFazer || undefined,
                camadas: cTarefa,
              })
            } else {
              html = renderFaseFazerHtml({
                instancia: inst,
                estado,
                apontou: Boolean(estado?.apontou),
                dica: dicaFazer || undefined,
                camadas: cTarefa,
              })
            }
          }
        }
      }

      tarefaEl.innerHTML = html
      tarefaEl.hidden = !html
      if (!html) return

      tarefaEl.querySelectorAll<HTMLButtonElement>('[data-tarefa-rota]').forEach(b => {
        b.onclick = () => {
          const rid = b.dataset.tarefaRota as RotaId
          if (rid === 'completa' || rid === 'curta' || rid === 'minima') {
            rotaMentor = rid
            desenharTarefa()
          }
        }
      })
      tarefaEl.querySelectorAll<HTMLButtonElement>('[data-tarefa-ouvir]').forEach(b => {
        b.onclick = () => {
          if (!instAtiva) return
          const exp = instAtiva.expressoes[Number(b.dataset.tarefaOuvir)]
          if (!exp) return
          try {
            if (d.tarefas?.tocarAudio?.(instAtiva.mentorNpc, exp.fala.orig, exp.fala.pt)) return
            if (d.voz) void tocador.tocar(exp.fala.orig, ritmo(), 'ensaio').catch(() => {})
          } catch { /* degrada limpo sem áudio */ }
        }
      })
      tarefaEl.querySelectorAll<HTMLButtonElement>('[data-tarefa-acao]').forEach(b => {
        b.onclick = () => {
          const acao = b.dataset.tarefaAcao
          if (acao === 'abrir-caderno') { definirSubpainel('caderno'); return }
          if (acao === 'ir-npc') {
            const alvo = b.dataset.npc
            if (alvo && d.tarefas?.abrirNpc) { fechar(); d.tarefas.abrirNpc(alvo) }
            return
          }
          if (!instAtiva || !d.tarefas) return
          const inst = instAtiva
          if (acao === 'iniciar') {
            d.tarefas.atualizar(p => { iniciarTarefa(p, inst, Date.now()) })
            desenharTarefa()
          } else if (acao === 'ensaiar') {
            ensaiandoMentor = !ensaiandoMentor
            ocultarEnsaio = false
            d.tarefas.atualizar(p => { registrarMentorVisto(p, inst, Date.now()) })
            desenharTarefa()
          } else if (acao === 'ensaio-ocultar') {
            ocultarEnsaio = !ocultarEnsaio
            desenharTarefa()
          } else if (acao === 'confirmar-ensaio') {
            ensaiandoMentor = false
            ocultarEnsaio = false
            d.tarefas.atualizar(p => { registrarMentorVisto(p, inst, Date.now(), { ensaiou: true, avancar: true }) })
            desenharTarefa()
          } else if (acao === 'avancar-fazer') {
            d.tarefas.atualizar(p => { registrarMentorVisto(p, inst, Date.now(), { avancar: true }) })
            desenharTarefa()
          } else if (acao === 'apontar') {
            const atual = Boolean(d.tarefas.progresso().porId[inst.id]?.apontou)
            d.tarefas.atualizar(p => { marcarApontarTarefa(p, inst, !atual, Date.now()) })
            desenharTarefa()
          } else if (acao === 'usar-minima') {
            const falaMin = inst.rotas.minima?.fala.orig
            if (!falaMin) return
            d.tarefas.atualizar(p => { marcarApontarTarefa(p, inst, true, Date.now()) })
            void enviar(falaMin, { falado: false })
          } else if (acao === 'ajuda-variacao') {
            const v = inst.variacao
            if (!v) return
            const lista = v.escolhasGuiadas?.length ? v.escolhasGuiadas : v.respostasValidas.slice(0, 2)
            const escolha = lista[Number(b.dataset.tarefaEscolha ?? 0)]
            if (!escolha) return
            void enviar(escolha.orig, { falado: false, sugestaoTocada: escolha, escolhaVariacao: true })
          } else if (acao === 'ajuda-pos-problema') {
            const lista = inst.conversaPosProblema?.escolhasGuiadas ?? []
            const escolha = lista[Number(b.dataset.tarefaEscolha ?? 0)]
            if (!escolha) return
            void enviar(escolha.orig, { falado: false, sugestaoTocada: escolha })
          } else if (acao === 'concluir-pos-problema') {
            let av: ReturnType<typeof avaliarTurnoFazer> | null = null
            d.tarefas.atualizar(p => {
              const est = p.porId[inst.id]
              if (!est || est.premioAplicado) return
              av = avaliarConversaPosProblema(inst, est, { entrada: '', pular: true, npcNome: ficha.nome })
              est.atualizadaEm = Date.now()
            })
            if (av) concluirEtapaTarefa(inst, av)
          } else if (acao === 'aceitar-troco') {
            let av: ReturnType<typeof avaliarTurnoFazer> | null = null
            d.tarefas.atualizar(p => {
              const est = p.porId[inst.id] ?? {
                id: inst.id, cidade: inst.cidade, lang: inst.lang, fase: 'fazer', etapaFazer: 'troco',
                iniciadaEm: Date.now(), atualizadaEm: Date.now(),
              }
              p.porId[inst.id] = est
              av = avaliarTurnoFazer(inst, est, { entrada: '', aceitarTroco: true, npcNome: ficha.nome })
            })
            if (av) concluirEtapaTarefa(inst, av)
          }
        }
      })
    }

    /**
     * Fala nova do morador: ganha ênfase (só ela) e a rolagem mostra o COMEÇO dela, com a fala do jogador logo acima
     * quando couber. Se a resposta inteira cabe na tela, rola até o fim como antes; se não cabe (vários balões +
     * aparte do professor), para no início, para ler de cima para baixo.
     */
    const rolarParaNovo = (bloco: HTMLElement) => {
      falas.querySelectorAll?.('.cl-novo').forEach(x => { if (x !== bloco) x.classList.remove('cl-novo') })
      bloco.classList?.add('cl-novo')
      const alto = typeof falas.clientHeight === 'number' ? falas.clientHeight : 0
      const topo = typeof bloco.offsetTop === 'number' ? bloco.offsetTop - (falas.offsetTop ?? 0) : NaN
      const anterior = bloco.previousElementSibling as HTMLElement | null
      const doJogador = anterior?.classList?.contains('cl-jogador') && typeof anterior.offsetHeight === 'number' ? anterior.offsetHeight + 6 : 0
      if (!(alto > 0) || !Number.isFinite(topo) || falas.scrollHeight - topo <= alto) {
        falas.scrollTop = falas.scrollHeight
        return
      }
      const comJogador = topo - doJogador - 8
      // Fala do jogador + começo da resposta: só se ainda sobrar pelo menos metade da tela para a resposta.
      falas.scrollTop = Math.max(0, doJogador && doJogador < alto / 2 ? comJogador : topo - 8)
    }

    const mostrar = (
      r: ResultadoTurno,
      opts: {
        voz?: VozDoTurno
        falarAgora?: boolean
        entrada?: string
        falado?: boolean
        enviadoEm?: number
        porSugestao?: boolean
        escolhaVariacao?: boolean
        substituirBloco?: HTMLElement | null
        balaoJogador?: HTMLElement | null
        pedidoOriginal?: PedidoTurno
        confiancaFala?: number
      } = {},
    ) => {
      const rp = r.resposta
      const lex = d.lexicon?.length ? d.lexicon : undefined
      const ensinosTurno = extrairEnsinosDoTurno(r)
      const motivo = motivoLocalDe(r.metricas)
      const detalhe = detalheLocalDe(r.metricas)
      const entrada = opts.entrada ?? ''
      const limite = !r.tarefa && ehLimiteLocal(r, entrada)
      const bloco = document.createElement('div')
      bloco.className = 'cl-npc'
      bloco.dataset.turno = r.turno
      bloco.dataset.origem = r.metricas.origem
      if (motivo) bloco.dataset.motivoLocal = motivo
      if (detalhe) bloco.dataset.detalheLocal = detalhe
      if (limite) bloco.dataset.limiteLocal = 'true'

      bloco.innerHTML = rp.fala.map((x, i) => renderBalaoHtml(x, camadas, ficha.lang, i, lex)).join('')
        + rp.reformulacao.map(x => `<p class="cl-reform" title="forma natural do que você disse">↺ ${renderFala(x, camadas, ficha.lang, lex)}</p>`).join('')
        + rp.correcao.map(c => `<p class="cl-correcao">✎ <s>${esc(c.disse)}</s> → ${renderFala(c.natural, { ...camadas, orig: true }, ficha.lang, lex)}<small>${esc(c.porque)}</small></p>`).join('')
        + r.erros.acertou.map(e => `<p class="cl-evento">✓ acertou sozinho: ${esc(e.natural.orig)}</p>`).join('')
        + renderEnsinoHtml(ensinosTurno, camadas, ficha.lang, lex)
        + renderRecapitulacaoAulaHtml(r.aula, camadas, ficha.lang, lex)
        + (r.venda ? `<p class="cl-evento">🍡 ${esc(r.venda.pt)} na bolsa (−${r.venda.preco})</p>` : '')
        + (limite ? renderControleRetomarHtml(entrada, motivo ?? 'provedor') : '')

      // 🔊: toca pelo AudioContext da sessão ativa quando ligada, por VozNpc (servidor) ou pela URL da fala validada.
      bloco.querySelectorAll<HTMLButtonElement>('.cl-ouvir').forEach((b, i) => b.onclick = async () => {
        if (sessao?.ativa()) {
          if (await sessao.tocarBalao(r.turno, i)) return
        }
        if (voz) { voz.destravar(); ouvir(r, [i]); return }
        if (opts.voz?.disponivel) tocarUrl(urlVoz(r.turno, i))
      })
      ligarVocab(bloco)

      if (limite) {
        const btnRetomar = bloco.querySelector<HTMLButtonElement>('.cl-retomar-btn')
        const btnEditar = bloco.querySelector<HTMLButtonElement>('.cl-editar-btn')
        if (btnRetomar) {
          btnRetomar.onclick = () => {
            void enviar(entrada, { falado: Boolean(opts.falado), retomar: true, ...(opts.confiancaFala !== undefined ? { confiancaFala: opts.confiancaFala } : {}) })
          }
        }
        if (btnEditar) {
          btnEditar.onclick = () => {
            input.value = entrada
            input.focus()
          }
        }
        pendente = {
          texto: entrada,
          falado: Boolean(opts.falado),
          ...(opts.falado && opts.confiancaFala !== undefined ? { confiancaFala: opts.confiancaFala } : {}),
          turnoAnterior: r.turno,
          blocoAviso: bloco,
          balaoJogador: opts.balaoJogador ?? null,
          falaAviso: rp.fala.map(x => x.orig).join(' '),
          pedidoOriginal: opts.pedidoOriginal,
          porSugestao: opts.porSugestao,
        }
      } else {
        pendente = null
      }

      if (opts.substituirBloco && typeof opts.substituirBloco.replaceWith === 'function' && falas.contains(opts.substituirBloco)) {
        opts.substituirBloco.replaceWith(bloco)
      } else {
        falas.append(bloco)
      }
      if ((opts.falarAgora ?? true) && camadas.orig) ouvir(r, rp.fala.map((_, i) => i), opts.enviadoEm)
      ensinoTarefaExposto = r.tarefa?.modo === 'execucao' || r.tarefa?.modo === 'fechamento' ? ensinosTurno : []
      sugestoes = r.tarefa ? rp.sugestoes : sugestoesParaExibir(ficha, r, entrada, d.itens)
      sugestoesVistasNoTurno = false
      if (rp.fala.length && !limite) {
        const sep = ehLatino(ficha.lang) ? ' ' : ''
        ultimaFala = { orig: rp.fala.map(x => x.orig).join(sep), rom: rp.fala.map(x => x.rom).filter(Boolean).join(' '), pt: rp.fala.map(x => x.pt).join(' ') }
        historico.push({ quem: 'npc', texto: ultimaFala.orig })
        if (historico.length > 8) historico.splice(0, historico.length - 8)
      }
      if (subpainel === 'ajuda') definirSubpainel('nenhum')
      else atualizarChips()
      if (aulaEl) {
        const barraAula = renderProgressoAulaHtml(r.aula)
        aulaEl.innerHTML = barraAula
        aulaEl.hidden = !barraAula
      }
      const confiancaFala = opts.falado ? opts.confiancaFala : undefined
      const aviso = d.aoResultado(r, ficha, {
        entrada, canal: opts.falado ? 'fala' : 'escrita', ...(opts.porSugestao ? { porSugestao: true } : {}),
        ...(confiancaFala !== undefined ? { confiancaFala } : {}),
      })
      if (aviso) { const p = document.createElement('p'); p.className = 'cl-evento'; p.textContent = aviso; bloco.append(p) }
      // Microfone hesitante: aviso honesto (o jogo não mede pronúncia), sem mudar o crédito do turno.
      const avisoFala = avisoConfiancaFala(confiancaFala)
      if (avisoFala) { const p = document.createElement('p'); p.className = 'cl-evento cl-aviso-fala'; p.setAttribute('role', 'status'); p.textContent = avisoFala; bloco.append(p) }
      if (d.tarefas) {
        const entradaLimpa = entrada.trim()
        if (entradaLimpa) {
          const progAntes = d.tarefas.progresso()
          const papel = tarefaParaNpc(d.tarefas.instancias(), progAntes, ficha.id)
          if (papel && papel.papel === 'obstaculo' && !papel.estado?.premioAplicado) {
            let av: ReturnType<typeof avaliarTurnoFazer> | null = null
            const itensReconhecidos = r.evidencias.filter(e => e.iniciativa === 'jogador').map(e => e.item)
            d.tarefas.atualizar(p => {
              const est = p.porId[papel.instancia.id] ?? {
                id: papel.instancia.id,
                cidade: papel.instancia.cidade,
                lang: papel.instancia.lang,
                fase: 'fazer',
                etapaFazer: 'pedido',
                iniciadaEm: Date.now(),
                atualizadaEm: Date.now(),
              }
              if (est.fase === 'gancho' || est.fase === 'mentor') est.fase = 'fazer'
              p.porId[papel.instancia.id] = est
              if (est.fase === 'fechamento' && est.subetapa === 'conversa_pos_problema') {
                av = avaliarConversaPosProblema(papel.instancia, est, {
                  entrada: entradaLimpa,
                  assistida: opts.porSugestao,
                  resultadoMotor: r.tarefa,
                  itensReconhecidos,
                  canal: opts.falado ? 'fala' : 'escrita',
                  npcNome: ficha.nome,
                })
              } else {
                av = avaliarTurnoFazer(papel.instancia, est, {
                  entrada: entradaLimpa,
                  itensReconhecidos,
                  assistida: opts.porSugestao,
                  resultadoMotor: r.tarefa,
                  apontou: est.etapaFazer === 'pedido' && est.apontou,
                  usouEscolhaVariacao: opts.escolhaVariacao,
                  canal: opts.falado ? 'fala' : 'escrita',
                  npcNome: ficha.nome,
                })
              }
              est.atualizadaEm = Date.now()
            })
            if (av) concluirEtapaTarefa(papel.instancia, av, bloco, ensinosTurno, rp.fala)
          } else {
            const reenc = reencontroPendenteParaNpc(progAntes, ficha.cidade, ficha.id)
            if (reenc && r.tarefa?.evento === 'reencontro_consumido') {
              reencontroCumpridoNesta = true
              d.tarefas.atualizar(p => { marcarReencontroCumprido(p, reenc.tarefaId, ficha.id, Date.now()) })
              desenharTarefa()
            }
          }
        } else {
          desenharTarefa()
        }
      }
      if (subpainel === 'ajuda') definirSubpainel('nenhum')
      else atualizarChips()
      const emPosProblema = Boolean(
        d.tarefas && tarefaParaNpc(d.tarefas.instancias(), d.tarefas.progresso(), ficha.id)?.estado?.subetapa === 'conversa_pos_problema',
      )
      atualizarAvisoOffline(offlineEl, r.metricas.origem, motivo ?? undefined)
      atualizarStatusTurno(status, r.metricas.origem, motivo, emPosProblema ? 'nenhuma' : rp.acao)
      // Rola somente depois de atualizar chips, tarefa, selo e rodapé, para medir a área real de .cl-falas.
      rolarParaNovo(bloco)
    }

    /** Sugestões do morador que alguma ajuda pôs à vista neste turno (o servidor trata como apoio, não autonomia). */
    const sugestoesExpostas = (a?: AjudasDoTurno): Fala[] => !a?.exposicoes.length ? [] : sugestoes.filter(sg =>
      a.exposicoes.some(e => e.texto.length >= 2 && (sg.orig.includes(e.texto) || e.texto.includes(sg.orig))))

    // Modalidade real do turno: a frase que o 🎤 transcreveu foi falada; a digitada, escrita.
    let veioDaVoz = false
    let confiancaDaVoz: number | undefined
    const unirSugestoes = (a: readonly Fala[], b: readonly Fala[]): Fala[] => [...a, ...b.filter(x => !a.some(y => y.orig === x.orig))]
    /** Sugestões que o jogador tem à vista agora (chips de A1 ou 💡): copiá-las é apoio, nunca domínio. */
    const mostradasAgora = (): Fala[] => {
      const papel = d.tarefas && tarefaParaNpc(d.tarefas.instancias(), d.tarefas.progresso(), ficha.id)
      const estado = papel && papel.estado
      const inst = papel && papel.instancia
      const guiadas = estado?.oferecendoEscolha && inst
        ? estado.etapaFazer === 'variacao' ? inst.variacao?.escolhasGuiadas ?? inst.variacao?.respostasValidas ?? []
          : estado.fechamentoEtapa === 'conversa' ? inst.conversaPosProblema?.escolhasGuiadas ?? [] : []
        : []
      return unirSugestoes(sugestoesVistasNoTurno ? sugestoes.slice(0, 3) : [], [...guiadas, ...ensinoTarefaExposto])
    }
    let ultimoPorSugestaoVoz = false
    /**
     * `concl`: id do turno (modo voz) ou o que as ajudas deixaram neste turno (exposições e intenções consultadas).
     * `mostradas`: sugestões tocadas ou à vista neste turno (somam-se às que as ajudas expuseram).
     */
    const pedido = (entrada: string, falado = false, concl?: string | { turno?: string; ajudasDoTurno?: AjudasDoTurno }, mostradas: Fala[] = mostradasAgora()): PedidoTurnoVoz => {
      const info = typeof concl === 'string' ? { turno: concl } : concl
      const emModoVoz = Boolean(sessao?.ativa() || (!entrada && opcoes.voz))
      const tarefa = payloadTarefaAtual()
      const pauta = pautaAtiva()
      return {
        turno: info?.turno ?? novoTurno(), cidade: ficha.cidade, npc: ficha.id, entrada, nivel: d.nivel(), hora: d.hora(), tJogo: d.tJogo(),
        dinheiro: d.dinheiro(), missao: d.missao(ficha.id), revisar: d.revisar(ficha.lang),
        camadas: { rom: camadas.rom && temRomanizacao(ficha.lang), pt: camadas.pt }, sugestoesMostradas: unirSugestoes(mostradas, sugestoesExpostas(info?.ajudasDoTurno)),
        ...(falado ? { canal: 'fala' as const } : {}),
        ...(emModoVoz ? { modoVoz: true } : {}),
        ...(info?.ajudasDoTurno ? { ajudasDoTurno: info.ajudasDoTurno } : {}),
        enredo: d.enredo?.(ficha.id) ?? '', assuntos: d.assuntos?.(ficha.id) ?? [],
        ...(pauta ? { pautaId: pauta.pautaId, beatAtual: pauta.beatAtual, beatResolvido: pauta.beatResolvido } : {}),
        // Modo texto com som ligado (fora da sessão de voz contínua): o servidor adianta o áudio das falas.
        ...(voz && !voz.mudo() && camadas.orig && !emModoVoz ? { voz: true } : {}),
        ...(tarefa ? { tarefa } : {}),
      }
    }

    /**
     * Rede de segurança da cena-aula: sem rede, timeout, erro HTTP ou `origem === 'local'` (API falhou / teto diário),
     * fecha a folha da conversa livre e devolve a cena à árvore roteirizada exatamente no `beatAtual`.
     */
    const acionarFallbackSeAula = (res: ResultadoTurno, falhaTransporte?: MotivoFallbackTransporte): boolean => {
      const pauta = pautaAtiva()
      if (!pauta) return false
      if (!falhaTransporte && res.metricas.origem !== 'local') return false
      const motivo = falhaTransporte ?? 'local'
      fechar()
      d.voltarParaArvore?.(ficha.id, pauta.beatAtual, motivo)
      return true
    }

    // 🎙️ Conversa por voz (#678): um toque liga áudio + microfone; a sessão manda um turno por fala
    const meuBalao = (t: string) => {
      const meu = document.createElement('p')
      meu.className = 'cl-jogador'
      meu.textContent = t
      falas.append(meu)
      falas.scrollTop = falas.scrollHeight
      return meu
    }
    const balaoDe = (turnoId: string, i: number) => falas.querySelector<HTMLElement>(`.cl-npc[data-turno="${CSS.escape(turnoId)}"] .cl-balao[data-i="${i}"]`)
    let sessao: VozSessao<ResultadoTurno> | null = null
    const sessaoViva = () => sessao
    const criarSessao = () => {
      const ad = (d.adaptadoresVoz ?? (() => criarAdaptadoresNavegador()))()
      return criarVozSessao<ResultadoTurno>({
        ...ad, api: API, fetch: fVoz, cidade: () => ficha.cidade, npc: () => ficha.id, lang: () => ficha.lang,
        perfil: perfilVoz, pausaAprendizMs: pausaVoz, reconhecedor: fabricaVoz,
        enviarTurno: criarEnvioVoz((ent, fl, t) => pedido(ent, fl, t), transporteVoz),
        aoResposta: rv => {
          if (acionarFallbackSeAula(rv.dados)) return
          mostrar(rv.dados, {
            voz: rv.voz, falarAgora: false, entrada: ultimaEntradaVoz, falado: ultimoCanalVoz === 'fala', porSugestao: ultimoPorSugestaoVoz,
            ...(ultimoCanalVoz === 'fala' && ultimaConfiancaVoz !== undefined ? { confiancaFala: ultimaConfiancaVoz } : {}),
          })
        },
        aoEscuta: evs => conta.espelhar(evs),
        aoTranscricao: t => { ultimaEntradaVoz = t; ultimoCanalVoz = 'fala'; ultimaConfiancaVoz = undefined; ultimoPorSugestaoVoz = false; historico.push({ quem: 'jogador', texto: t }); meuBalao(t) },
        aoEstado: (e, msg) => { estadoVoz = e; desenharBarra(); if (msg !== undefined && e !== 'parado') status.textContent = msg },
        aoCorte: (turnoId, i) => {
          const b = balaoDe(turnoId, i)
          if (b && !b.querySelector('.cl-interrompida')) { b.classList.add('cl-cortada'); b.insertAdjacentHTML('beforeend', MARCA_INTERROMPIDA) }
          b?.classList.remove('cl-tocando')
          // os seguintes da fila nunca tocaram
          falas.querySelectorAll<HTMLElement>(`.cl-npc[data-turno="${CSS.escape(turnoId)}"] .cl-balao`).forEach(x => { if (Number(x.dataset.i) > i) x.classList.add('cl-nao-ouvida') })
        },
        aoBalao: (turnoId, i, tocando) => balaoDe(turnoId, i)?.classList.toggle('cl-tocando', tocando),
        aoMetrica: m => { telemetria.registrar(m); if (!testeEl.hidden) desenharTeste() },
      })
    }
    let ultimaAbertura: RespostaVoz<ResultadoTurno> | null = null
    const ligarVoz = () => {
      if (ocupado) return
      if (sessao?.ativa()) { sessao.encerrar(); sessao = null; sessaoAtual = null; estadoVoz = 'parado'; desenharBarra(); status.textContent = ''; return }
      vozFala?.parar()
      vozCidadeCtrl?.parar()
      d.pararAudio?.()
      voz?.parar()
      tocador.parar()
      pararAmostra()
      if (continua) { continua = false; raiz.querySelector<HTMLButtonElement>('.cl-continua')?.setAttribute('aria-pressed', 'false') }
      sessao = criarSessao()
      sessaoAtual = sessao
      // ainda dentro do toque: a sessão destrava o áudio e pede o microfone antes de qualquer await
      void sessao.iniciar(ultimaAbertura)
      ultimaAbertura = null
    }
    const desenharBarra = () => {
      vozSlot.innerHTML = renderBarraVozHtml({ ativa: Boolean(sessao?.ativa()), destaque: Boolean(opcoes.voz) && !sessao, estado: estadoVoz, suportado: vozSuportada })
      const b = vozSlot.querySelector<HTMLButtonElement>('.cl-voz-btn')
      if (b) { b.disabled = abrindo; if (abrindo) b.textContent = '… preparando conversa'; b.onclick = ligarVoz }
    }
    desenharBarra()
    desenharTarefa()

    // ⏱️ Teste: tempos por turno, perfil de áudio, pausa de aprendiz, troca de morador e amostras de voz
    const guardarPref = () => gravar(CHAVE_VOZ, JSON.stringify({ perfil: perfilVoz, pausa: pausaVoz }))
    const desenharTeste = () => {
      testeEl.innerHTML = renderPainelTesteHtml({
        turnos: telemetria.lista(), perfil: perfilVoz, pausaMs: pausaVoz, npcAtual: ficha.id, cidade: ficha.cidade,
        moradores: moradoresParaTeste(d.fichas), vozes: vozesCache.has(ficha.cidade) ? [...(vozesCache.get(ficha.cidade) ?? []), ...(ficha.cidade === 'cairo' ? [] : vozesCache.get('cairo') ?? [])] : null, msg: msgTeste,
      })
      testeEl.querySelectorAll<HTMLButtonElement>('[data-vt-perfil]').forEach(b => b.onclick = () => { perfilVoz = b.dataset.vtPerfil as PerfilAudio; sessao?.definirPerfil(perfilVoz); guardarPref(); desenharTeste() })
      testeEl.querySelectorAll<HTMLButtonElement>('[data-vt-pausa]').forEach(b => b.onclick = () => { pausaVoz = Number(b.dataset.vtPausa); sessao?.definirPausa(pausaVoz); guardarPref(); desenharTeste() })
      testeEl.querySelectorAll<HTMLButtonElement>('[data-vt-npc]').forEach(b => b.onclick = () => {
        const outro = b.dataset.vtNpc!
        if (outro === ficha.id) return
        fechar()
        void abrir(outro, { voz: true, modoTeste: true })
      })
      testeEl.querySelector<HTMLButtonElement>('[data-vt-copiar]')!.onclick = async () => {
        const txt = telemetria.relatorio(typeof navigator !== 'undefined' ? navigator.userAgent : '')
        try { await navigator.clipboard.writeText(txt); msgTeste = 'relatório copiado' } catch { msgTeste = 'não deu para copiar: segure o texto da tabela' }
        desenharTeste()
      }
      testeEl.querySelectorAll<HTMLButtonElement>('[data-vt-amostra]').forEach(b => b.onclick = () => {
        sessao?.encerrar()
        tocarUrl(`${API}/conversa/voz/amostra?cidade=${encodeURIComponent(b.dataset.vtCidade ?? ficha.cidade)}&npc=${encodeURIComponent(b.dataset.vtAmostra!)}&candidata=${b.dataset.vtCand}`, () => { msgTeste = 'amostra indisponível agora'; desenharTeste() })
      })
      testeEl.querySelectorAll<HTMLButtonElement>('[data-vt-roteiro]').forEach(b => b.onclick = () => { sessao?.encerrar(); tocarUrl(b.dataset.vtRoteiro!) })
    }
    const carregarVozes = async () => {
      await Promise.all([...new Set([ficha.cidade, 'cairo'])].map(async cidade => {
        if (vozesCache.get(cidade)) return
        try {
          const r = await f(`${API}/conversa/vozes?cidade=${encodeURIComponent(cidade)}`, { credentials: 'same-origin', signal: acTela.signal })
          if (!acTela.signal.aborted) vozesCache.set(cidade, r.ok ? normalizarVozes(await r.json()) : null)
        } catch { if (!acTela.signal.aborted) vozesCache.set(cidade, null) }
      }))
      if (aberta && el === raiz && !testeEl.hidden) desenharTeste()
    }
    const alternarTeste = (abrirPainel = testeEl.hidden) => {
      testeEl.hidden = !abrirPainel
      testeBtn.setAttribute('aria-pressed', String(abrirPainel))
      if (abrirPainel) { desenharTeste(); void carregarVozes() }
    }
    testeBtn.onclick = () => alternarTeste()
    if (opcoes.modoTeste) alternarTeste(true)

    // 💡 Me ajuda a responder + 🌐 Traduzir: estado sem DOM no controlador; aqui só desenho e eventos.
    const cliente = criarClienteAssistente({ fetch: f, api: API })
    const tocador = criarTocadorAssistente({
      buscar: (texto, finalidade) => cliente.voz(texto, finalidade, { cidade: ficha.cidade, npc: ficha.id, lang: ficha.lang }),
      antesDeTocar: () => { voz?.destravar(); voz?.parar() },
    })
    const ajudasEl = raiz.querySelector('.cl-ajudas') as HTMLElement
    const btnTraduzir = raiz.querySelector<HTMLButtonElement>('.cl-traduzir')
    let chaveDestaque = ''
    const desenharAjudas = () => {
      const e = ajudas.estado()
      const html = renderAjudasHtml(e, { lang: ficha.lang, nome: ficha.nome, rascunho: input.value })
      ajudasEl.innerHTML = html
      ajudasEl.hidden = !html
      btnAjuda.setAttribute('aria-expanded', String(e.painel || subpainel === 'ajuda'))
      btnTraduzir?.setAttribute('aria-expanded', String(e.tradutor.aberto))
      const a = analisarRascunho(input.value, ficha.lang)
      chaveDestaque = `${a.estado}|${a.destaque}`
    }
    const ajudas = criarAjudas({
      ficha, campo: input,
      contexto: () => ({
        conversa: conversaId, ultimaFala, historico: historico.slice(-8), sugestoes,
        ...(d.missao(ficha.id) ? { missao: d.missao(ficha.id) } : {}),
        lembrancas: lembrancasDoRegistro(conta.partida().registro.evidencias, ficha.lang, id => d.fichas[id]?.nome),
      }),
      // Só um toque explícito em "Enviar" chega aqui: o ensaio e a prévia nunca dão o turno ao morador sozinhos.
      enviar: texto => { input.value = texto; formEl.requestSubmit() },
      tocar: (texto, ritmoAudio, finalidade) => tocador.tocar(texto, ritmoAudio, finalidade),
      fabricaVoz,
      pararAudio: () => { vozCidadeCtrl?.parar(); vozFalaCtrl?.parar(); d.pararAudio?.(); tocador.parar(); voz?.parar() },
      aoMudar: () => { if (aberta) desenharAjudas() },
    })
    input.addEventListener('input', () => {
      if (!ajudas.estado().painel) return
      const a = analisarRascunho(input.value, ficha.lang)
      if (`${a.estado}|${a.destaque}` !== chaveDestaque) desenharAjudas()
    })
    const valorDe = (b: HTMLElement, sel: string) => b.closest('form, .cl-aj-resultado, .cl-tradutor')?.querySelector<HTMLInputElement>(sel)?.value ?? ''
    raiz.addEventListener('click', ev => {
      const b = (ev.target as Element | null)?.closest?.<HTMLElement>('[data-a]')
      if (!b || !b.closest('.cl-ajudas, .cl-form') || (b as HTMLButtonElement).disabled) return
      ev.preventDefault()
      const i = Number(b.dataset.i ?? 0)
      switch (b.dataset.a) {
        case 'tr-alternar': {
          vozFalaCtrl?.parar()
          // sub-painel exclusivo: abrir o 🌐 tradutor fecha o 💡 (nunca dois painéis de ajuda à vista)
          if (!ajudas.estado().tradutor.aberto && subpainel !== 'nenhum') definirSubpainel('nenhum')
          ajudas.alternarTradutor()
          if (ajudas.estado().tradutor.aberto) ajudasEl.querySelector<HTMLTextAreaElement>('.cl-tr-original')?.focus()
          break
        }
        case 'tr-fechar': ajudas.fecharTradutor(); btnTraduzir?.focus(); break
        case 'tr-traduzir': void ajudas.traduzir(); break
        case 'tr-simplificar': void ajudas.simplificar(); break
        case 'tr-ouvir': void ajudas.ouvirTraducao(); break
        case 'tr-usar': ajudas.usarNoRascunho(); break
        case 'tr-enviar': ajudas.enviarTraducao(); break
        case 'tr-descartar': ajudas.descartarTraducao(); break
        case 'acao': void ajudas.acionar(b.dataset.ajuda as AcaoAjuda | 'naturalidade'); break
        case 'tom': void ajudas.ajustarTom(b.dataset.tom as TomUI); break
        case 'ideia': ajudas.escolherIdeia(i); break
        case 'autoral-ok': ajudas.ideiaAutoral(valorDe(b, 'input[name="autoral"]')); break
        case 'palavra': ajudas.inserirPalavra(i); break
        case 'comeco-continuar': ajudas.comecoContinuar(); break
        case 'comeco-pista': void ajudas.comecoPista(); break
        case 'comeco-inteira': ajudas.comecoInteira(); break
        case 'parecido-usar': ajudas.parecidoUsar(); break
        case 'parecido-nova': void ajudas.aprenderNova(); break
        case 'ensaio-normal': void ajudas.ensaioOuvir(1); break
        case 'ensaio-devagar': void ajudas.ensaioOuvir(0.72); break
        case 'ensaio-texto': ajudas.ensaioAlternarTexto(); break
        case 'ensaio-gravar': ajudas.ensaioGravar(); break
        case 'ensaio-repetir': ajudas.ensaioRepetir(); break
        case 'ensaio-editar': ajudas.ensaioEditar(); break
        case 'ensaio-enviar': ajudas.ensaioEnviar(); break
        case 'natural-usar': ajudas.usarSugestaoNatural(); break
      }
    })
    // Digitar no tradutor não redesenha nada (o foco e o cursor ficam onde estão).
    ajudasEl.addEventListener('input', ev => {
      const c = ev.target as HTMLTextAreaElement
      if (c.dataset?.campo === 'tr-original') {
        ajudas.definirOriginal(c.value)
        ajudasEl.querySelector('.cl-tr-previa')?.remove()
      }
      else if (c.dataset?.campo === 'tr-editar') ajudas.editarPrevia(c.value)
    })
    ajudasEl.addEventListener('change', ev => {
      const c = ev.target as HTMLSelectElement
      if (c.dataset?.campo === 'tr-origem') void ajudas.definirOrigem(c.value)
    })
    ajudasEl.addEventListener('submit', ev => {
      const fm = ev.target as HTMLFormElement
      if (fm.dataset?.form !== 'autoral') return
      ev.preventDefault()
      ajudas.ideiaAutoral(fm.querySelector<HTMLInputElement>('input[name="autoral"]')?.value ?? '')
    })
    const enviar = async (
      textoBruto: string,
      opts: { falado?: boolean; confiancaFala?: number; sugestaoTocada?: Fala; retomar?: boolean; escolhaVariacao?: boolean } = {},
    ) => {
      let t = textoBruto.trim()
      if (!t) return
      const alvoRetomada = pendente && (opts.retomar || normalizarComparacao(t) === normalizarComparacao(pendente.texto))
        ? pendente
        : null
      if (alvoRetomada) t = alvoRetomada.texto
      const original = alvoRetomada?.pedidoOriginal
      const falado = Boolean(alvoRetomada?.falado ?? opts.falado)
      // Confiança do microfone só acompanha o turno falado; a retomada reaproveita a da fala original.
      const confiancaFala = falado ? (alvoRetomada ? alvoRetomada.confiancaFala : opts.confiancaFala) : undefined
      // Sugestão tocada (1 toque) ou à vista neste turno: entra como apoio via `sugestoesMostradas`, nunca domínio.
      const sugMostradas = opts.sugestaoTocada
        ? [opts.sugestaoTocada, ...sugestoes.filter(x => x !== opts.sugestaoTocada)].slice(0, 3)
        : mostradasAgora()
      // A cópia digitada da sugestão também é apoio ao fechar uma cena pela conversa.
      const assistida = Boolean(opts.sugestaoTocada) || entradaDeSugestao(ficha.lang, t, sugMostradas)

      if (sessao?.ativa() && (alvoRetomada || !sessao.pronta())) sessao.encerrar()
      if (sessao?.ativa()) {
        // modo voz: o texto digitado (ou o chip tocado) corta o que estiver tocando e vira UM turno da sessão
        const conclVoz = ajudas.concluirTurno(t)
        if (subpainel === 'ajuda') definirSubpainel('nenhum')
        chipsEl.hidden = true
        ultimaEntradaVoz = t
        ultimoCanalVoz = falado ? 'fala' : 'escrita'
        ultimaConfiancaVoz = confiancaFala
        ultimoPorSugestaoVoz = assistida || entradaDeSugestao(ficha.lang, t, sugestoesExpostas(conclVoz?.ajudasDoTurno))
        historico.push({ quem: 'jogador', texto: t })
        meuBalao(t)
        if (!opts.sugestaoTocada) input.value = ''
        void sessao.enviarTexto(t)
        return
      }
      if (ocupado) return

      // Enviar é um gesto do jogador: destrava o áudio (iPhone) e corta na hora o que o morador ainda dizia.
      voz?.destravar()
      const corte = voz?.parar() ?? null
      const enviadoEm = performance.now()
      if (d.medir && corte !== null) medida(`✂ fala do morador cortada em ${corte.toFixed(1)} ms`)
      ocupado = true
      // Fecha as ajudas do turno (desfechos, turno elegível) e manda o que ficou exposto junto com a fala.
      const concl = ajudas.concluirTurno(t)
      // Cópia de uma sugestão que as seis ajudas (#744) deixaram à vista também é apoio, nunca domínio.
      const porSugestao = Boolean(alvoRetomada?.porSugestao) || assistida || entradaDeSugestao(ficha.lang, t, sugestoesExpostas(concl?.ajudasDoTurno))
      if (subpainel === 'ajuda') definirSubpainel('nenhum')
      chipsEl.hidden = true

      let balaoJogador: HTMLElement | null = null
      let turnoIdEnvio = novoTurno()

      if (alvoRetomada) {
        // Retomada idempotente: novo turnoId (nunca repetido: true), sem duplicar balão nem histórico.
        balaoJogador = alvoRetomada.balaoJogador
        while (turnoIdEnvio === alvoRetomada.turnoAnterior) turnoIdEnvio = novoTurno()
        retirarFallbackLocalRecente(alvoRetomada.texto, alvoRetomada.falaAviso)
        alvoRetomada.blocoAviso.querySelectorAll<HTMLButtonElement>('.cl-retomar button').forEach(b => { b.disabled = true })
        const btnR = alvoRetomada.blocoAviso.querySelector<HTMLButtonElement>('.cl-retomar-btn')
        if (btnR) btnR.textContent = '… tentando novamente'
        if (normalizarComparacao(input.value) === normalizarComparacao(alvoRetomada.texto)) input.value = ''
      } else {
        limparPendente()
        balaoJogador = meuBalao(t)
        if (!opts.sugestaoTocada) input.value = ''
        historico.push({ quem: 'jogador', texto: t })
        if (historico.length > 8) historico.splice(0, historico.length - 8)
      }

      delete status.dataset.origem
      delete status.dataset.motivoLocal
      status.textContent = '…'
      try {
        const ajudasDoTurno = original?.ajudasDoTurno
          ? {
              exposicoes: [...original.ajudasDoTurno.exposicoes, ...(concl?.ajudasDoTurno?.exposicoes ?? [])].slice(0, 16),
              intencoesConsultadas: [...new Set([...(original.ajudasDoTurno.intencoesConsultadas ?? []), ...(concl?.ajudasDoTurno?.intencoesConsultadas ?? [])])].slice(0, 8),
            }
          : concl?.ajudasDoTurno
        const expostas = original?.sugestoesMostradas ?? []
        const sug = [...expostas, ...sugMostradas.filter(x => !expostas.some(y => y.orig === x.orig))].slice(0, 3)
        const ped = pedido(t, falado, { ...concl, ajudasDoTurno, turno: turnoIdEnvio }, sug)
        if (alvoRetomada) ped.retoma = alvoRetomada.turnoAnterior
        if (ped.tarefa && opts.escolhaVariacao) ped.tarefa.usouEscolha = true
        // Fala adiantada: o morador aparece assim que o modelo escreve a fala (2–3 s); ensino, correção e
        // sugestões entram no mesmo lugar quando o resto do turno chega.
        let provisorio: HTMLElement | null = null
        let mostrados = 0
        // Chega a lista acumulada a cada balão pronto: só os novos entram, antes do aviso "preparando a dica".
        const aoParcial = (fala: Fala[]) => {
          if (!aberta || el !== raiz || acTela.signal.aborted) return
          const novos = fala.slice(mostrados, 4)
          if (!novos.length) return
          const lex = d.lexicon?.length ? d.lexicon : undefined
          const primeiro = !provisorio
          if (!provisorio) {
            provisorio = document.createElement('div')
            provisorio.className = 'cl-npc cl-provisorio'
            provisorio.innerHTML = '<p class="cl-preparando">… preparando a dica</p>'
            if (alvoRetomada?.blocoAviso && falas.contains(alvoRetomada.blocoAviso)) alvoRetomada.blocoAviso.after(provisorio)
            else falas.append(provisorio)
          }
          const aviso = provisorio.querySelector('.cl-preparando')
          const html = novos.map((x, i) => renderBalaoHtml(x, camadas, ficha.lang, mostrados + i, lex)).join('')
          if (aviso && typeof aviso.insertAdjacentHTML === 'function') aviso.insertAdjacentHTML('beforebegin', html)
          else provisorio.insertAdjacentHTML?.('afterbegin', html)
          mostrados += novos.length
          rolarParaNovo(provisorio)
          if (primeiro) status.textContent = ''
        }
        const x = await turnoCompleto(ped, acTela.signal, true, aoParcial)
        const prov = provisorio as HTMLElement | null
        if (prov && alvoRetomada) prov.remove()
        if (!(x && aberta && el === raiz)) prov?.remove()
        if (x && aberta && el === raiz) {
          if (acionarFallbackSeAula(x.resultado, x.falhaTransporte)) { prov?.remove(); return }
          mostrar(x.resultado, {
            voz: x.voz,
            entrada: t,
            falado,
            ...(confiancaFala !== undefined ? { confiancaFala } : {}),
            enviadoEm,
            porSugestao,
            escolhaVariacao: opts.escolhaVariacao,
            substituirBloco: alvoRetomada?.blocoAviso ?? (prov && falas.contains(prov) ? prov : null),
            balaoJogador,
            pedidoOriginal: ped as PedidoTurno,
          })
        }
      } finally { ocupado = false }
    }

    btnAjuda.onclick = () => { vozFalaCtrl?.parar(); definirSubpainel(alternarSubpainel(subpainel, 'ajuda')) }
    btnCaderno.onclick = () => definirSubpainel(alternarSubpainel(subpainel, 'caderno'))

    formEl.addEventListener('submit', async ev => {
      ev.preventDefault()
      const t = input.value.trim()
      const falado = veioDaVoz
      const confiancaFala = falado ? confiancaDaVoz : undefined
      veioDaVoz = false
      confiancaDaVoz = undefined
      await enviar(t, { falado, ...(confiancaFala !== undefined ? { confiancaFala } : {}) })
    })
    // 🎤 na fala livre: a transcrição vai para o campo e é enviada como um turno normal
    const vozFala = ligarVozEm(formEl, 'cl', {
      fabrica: fabricaVoz,
      lang: () => ficha.lang,
      estado: vozEstado,
      // Abrir o microfone corta o morador: senão o aparelho ouviria a própria fala dele.
      pararAudio: () => { sessao?.encerrar(); vozCidadeCtrl?.parar(); d.pararAudio?.(); voz?.destravar(); voz?.parar(); tocador.parar(); pararAmostra() },
      aoTexto: (texto, _idioma, confianca) => { input.value = texto; veioDaVoz = true; confiancaDaVoz = confianca; formEl.requestSubmit() },
      aoEstado: ouvindo => { if (ouvindo) status.textContent = '🎤 ouvindo…'; else if (status.textContent === '🎤 ouvindo…') status.textContent = '' },
      aoErro: msg => { status.textContent = msg },
    })
    vozFalaCtrl = vozFala
    // 🎧 Conversa contínua: um toque liga; daí em diante o microfone abre quando o morador acaba de falar.
    const btnContinua = raiz.querySelector<HTMLButtonElement>('.cl-continua')
    if (btnContinua) {
      btnContinua.setAttribute('aria-pressed', String(continua))
      btnContinua.onclick = () => {
        continua = !continua
        gravar(CHAVE_CONTINUA, continua ? '1' : '0')
        btnContinua.setAttribute('aria-pressed', String(continua))
        if (continua && sessao?.ativa()) { sessao.encerrar(); sessao = null; sessaoAtual = null; estadoVoz = 'parado'; desenharBarra() }
        voz?.destravar()
        if (continua && !voz?.falando() && !ocupado && !ajudas.estado().painel && !ajudas.estado().tradutor.aberto) vozFala?.iniciar()
      }
    }

    function fechar() {
      if (!aberta) return
      aberta = false
      acTela.abort()
      // conversa por voz: microfone, áudio, fila e geração param aqui (✕, Esc, troca de cidade, pagehide)
      sessao?.encerrar()
      sessao = null
      sessaoAtual = null
      fecharAtual = null
      pararAmostra()
      vv?.removeEventListener('resize', ajustarViewport)
      vv?.removeEventListener('scroll', ajustarViewport)
      ajudas.abandonar()
      tocador.parar()
      vozFala?.parar()
      vozCidadeCtrl?.parar()
      vozCidadeCtrl = null
      voz?.parar()
      d.onCloseVocab?.()
      el?.remove(); el = null; d.aoFechar()
    }
    raiz.querySelector<HTMLButtonElement>('.cl-fechar')!.onclick = fechar
    // Esc fecha primeiro o 🌐 tradutor, depois o sub-painel aberto (💡 ajuda, cidade, caderno) e só então a conversa.
    raiz.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      const ea = ajudas.estado()
      if (ea.tradutor.aberto) { ajudas.fecharTradutor(); btnTraduzir?.focus() }
      else if (subpainel !== 'nenhum' || ea.painel) {
        const era = subpainel
        definirSubpainel('nenhum')
        if (ajudas.estado().painel) ajudas.fecharPainel()
        ;(era === 'caderno' ? btnCaderno : btnAjuda).focus()
      }
      else fechar()
    })
    fecharAtual = fechar

    status.textContent = 'preparando a saudação…'
    ocupado = true
    try {
      const x = await turnoCompleto(pedido(''), acTela.signal, true)
      if (!x || !aberta || el !== raiz) return true
      if (acionarFallbackSeAula(x.resultado, x.falhaTransporte)) return false
      // com voz pedida, a saudação espera o toque (o iPhone só toca áudio depois de um gesto)
      mostrar(x.resultado, { voz: x.voz, falarAgora: !opcoes.voz && !sessaoViva()?.ativa() })
      const rv = respostaVoz(x.resultado, x.voz)
      const viva = sessaoViva()
      if (viva?.ativa()) viva.lembrar(rv)
      else ultimaAbertura = rv
    } finally { ocupado = false; abrindo = false; if (aberta && el === raiz) desenharBarra() }
    return true
  }

  /** 📒 Caderno: evidência por item, unidades, lacunas, viagem, prova e prática fora do chat; ligar outro aparelho. */
  function htmlCaderno(lang: string): string {
    const c = caderno(conta.partida().registro, d.itens, lang, d.percurso)
    const n = c.porNivel
    const li = (x: string) => `<li>${x}</li>`
    const blocoTarefas = d.tarefas ? renderCadernoTarefasHtml(d.tarefas.progresso(), d.tarefas.vocab?.(), lang) : ''
    return `<p>${n.visto} vistos · ${n.entendido} entendidos · ${n.recuperado} ditos sozinho · ${n.reutilizado} reutilizados com outra pessoa</p>
      ${blocoTarefas}
      <h4>Percurso</h4><ul>${c.unidades.map(u => li(`${u.estado === 'feita' ? '✓' : u.estado === 'em curso' ? '✱' : u.estado === 'dispensada' ? '⤼' : '○'} ${esc(u.titulo)} <small>${u.nivel}</small>`)).join('')}</ul>
      ${c.erros.length ? `<h4>Meus erros (voltam até eu acertar)</h4><ul>${c.erros.map(e => li(`${esc(e.natural)} <small>${esc(e.pt)} · errei ${e.vezes}x, acertei ${e.acertos}x · ${esc(e.porque)}</small>`)).join('')}</ul>` : ''}
      ${c.lacunas.length ? `<h4>Ainda falta</h4><ul>${c.lacunas.map(l => li(`${esc(l.titulo)} <small>${esc(l.porque)}</small>`)).join('')}</ul>` : ''}
      <h4>Viagem</h4><p>${c.viagem.recuperados} de ${c.viagem.total} situações de viagem já ditas sozinho.${c.viagem.faltam.length ? ` Próximas: ${c.viagem.faltam.map(esc).join(' · ')}` : ''}</p>
      <h4>Prova</h4><ul>${c.prova.map(p => li(`${esc(p.exame)} · ${esc(p.secao)}: ${p.recuperados}/${p.total} ditos, ${p.vistos} vistos${p.interpretacao ? ' <small>(associação nossa)</small>' : ''}`)).join('')}</ul>
      <h4>Fora do chat</h4><ul>${c.foraDoChat.map(f => li(`${esc(f.titulo)} <small>${esc(f.como)}</small>`)).join('')}</ul>
      <h4>📱 Outro aparelho</h4>
      <button type="button" class="cl-ap-gerar alvo-toque">Gerar código para o outro aparelho</button>
      <form class="cl-ap-form"><input class="alvo-toque" maxlength="8" placeholder="tenho um código" autocomplete="off"><button type="submit" class="alvo-toque">ligar</button></form>
      <p class="cl-ap-msg" role="status"></p>`
  }

  /** Ligar outro aparelho: este mostra um código; o outro digita. */
  const codigoParaOutroAparelho = () => conta.codigo()
  const vincular = (codigo: string) => conta.vincular(codigo)

  return {
    criarAjudas, abrir, aberta: () => aberta,
    /** Fecha a conversa aberta (mesmo caminho do ✕). */
    fechar: () => fecharAtual?.(),
    /** Para só a voz (microfone, áudio, geração), mantendo a conversa na tela — ex.: app foi para o fundo. */
    encerrarVoz: () => sessaoAtual?.encerrar(),
    telemetria, conectar, turno, codigoParaOutroAparelho, vincular, partida: () => conta.partida(),
    temFicha: (npc: string) => Boolean(d.fichas[npc]),
    derivada: (npc: string) => Boolean(d.fichas[npc]?.cenaPrimeiro || d.fichas[npc]?.derivada),
  }
}
