// Painel da conversa livre: no celular abre como folha de baixo (deixando o morador à vista, expansível para tela
// cheia), sem foco automático no campo, com uma única barra de resposta e no máximo um sub-painel aberto por vez
// ('nenhum' | 'ajuda' | 'cidade' | 'caderno'). Cada fala do morador vem em três camadas (original, romanização,
// português) que o jogador oculta à vontade; em A1, 2–3 chips de resposta ficam à vista acima da barra (1 toque envia
// direto como apoio); ajudas ficam sob 💡 e 🌐 Traduzir junto ao campo (ui/conversa-livre-ajudas.ts, #724).
// O aparelho só manda o turno; quem responde e guarda a memória é o servidor (conta). Quando cai no modo local,
// classifica e informa honestamente a causa real ('sessao' | 'rede' | 'servidor' | 'provedor') e preserva a pergunta
// do jogador em caso de limite local para retomada idempotente (novo turnoId, sem duplicar balão nem histórico).
import { rotuloDir, rtlAttr } from './direcao-texto.ts'
import type { AjudasDoTurno, Ficha, Fala, Metricas, PedidoTurno, RespostaNpc, ResultadoTurno } from '../core/conversa/tipos.ts'
import { acharItens } from '../core/conversa/motor.ts'
import { FALAS_OCUPADO } from '../core/conversa/local.ts'
import { processarTurno } from '../core/conversa/turno.ts'
import { classificarFalhaHttp, ehRedirectResposta, type Conta } from './conta.ts'
import type { Percurso } from '../core/conversa/tipos.ts'
import type { ItemCurriculo } from '../core/curriculo.ts'
import { LEVELS, type Level } from '../core/types.ts'
import { esc } from './vocab.ts'
import { caderno } from '../core/conversa/caderno.ts'
import { ehLatino, normalizar } from '../core/conversa/escrita.ts'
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
/** Tempo máximo de espera do servidor (#657/#879): 20 s para Opus com esforço médio em rede móvel (nginx usa 30 s). */
export const TIMEOUT_CONVERSA_MS = 20_000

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
  aoResultado(r: ResultadoTurno, ficha: Ficha, turno: { entrada: string; canal: 'escrita' | 'fala'; porSugestao?: boolean }): string | void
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
  /**
   * Base canônica da cidade (#612): quando devolve algo, a ajuda ganha o acesso ao sub-painel exclusivo
   * "💬 Perguntar sobre a cidade" com perguntas canônicas, limites e encaminhamentos do morador.
   */
  conhecimento?(npc: string): ConsultaCidade | null
  /** Áudio e microfone da conversa por voz (padrão: WebAudio do navegador; testes injetam). */
  adaptadoresVoz?: () => { audio: AdaptadorAudio; microfone: AdaptadorMicrofone }
}

/** Como abrir a conversa: `voz` destaca o 🎙️ de 1 toque; `modoTeste` abre o painel ⏱️ com métricas e amostras. */
export interface OpcoesAbrir { voz?: boolean; modoTeste?: boolean }

/** Pedido com os campos da voz contínua (o servidor aceita `modoVoz` e `interrompeu`). */
export type PedidoTurnoVoz = PedidoTurno

const ESTADO_VOZ: Record<EstadoVoz, string> = {
  parado: '', ouvindo: '● ouvindo', pensando: '… pensando', falando: '🔊 falando', interrompido: '✋ interrompido', texto: '📝 texto',
}
export const rotuloEstadoVoz = (e: EstadoVoz) => ESTADO_VOZ[e]

/** Barra de 1 toque "🎙️ Conversa por voz" + instrução curta + indicador vivo. Função pura. */
export function renderBarraVozHtml(o: { ativa: boolean; destaque: boolean; estado: EstadoVoz; suportado: boolean }): string {
  if (!o.suportado) return '<div class="cl-voz"><small class="cl-voz-dica">Conversa por voz indisponível neste navegador: escreva.</small></div>'
  return `<div class="cl-voz${o.destaque ? ' cl-voz-destaque' : ''}" data-estado="${o.estado}">
        <button type="button" class="cl-voz-btn alvo-toque" aria-pressed="${o.ativa}">${o.ativa ? '⏹ Parar voz' : '🎙️ Conversa por voz'}</button>
        <span class="cl-voz-estado" role="status" aria-live="polite">${esc(rotuloEstadoVoz(o.estado))}</span>
        ${o.destaque || o.ativa ? '<small class="cl-voz-dica">Toque uma vez e fale. Pode interromper a qualquer momento.</small>' : ''}
      </div>`
}

/** Balão da fala do morador, endereçável por turno e índice (para tocar, marcar o que tocou e o que foi cortado). */
export function renderBalaoHtml(f: Fala, c: Camadas, lang: string, i: number): string {
  return `<p class="cl-balao" data-i="${i}"><button type="button" class="cl-ouvir alvo-toque" aria-label="ouvir">🔊</button>${renderFala(f, c, lang)}</p>`
}

/** Aparte do professor (Canal 2): agrupa 1 a 3 itens de ensino de forma legível, preservando `.cl-ensino` e direção RTL. Função pura. */
export function renderEnsinoHtml(ensino: readonly (Fala & { nota?: string })[], c: Camadas, lang: string): string {
  if (!ensino.length) return ''
  const itens = ensino.map(x => {
    const nota = x.nota?.trim() ?? ''
    const dirNota = nota ? rotuloDir(nota, lang) : {}
    const attrNota = dirNota.dir ? ` lang="${esc(dirNota.lang ?? lang)}" dir="rtl"` : ''
    return `<p class="cl-ensino">${renderFala(x, c, lang)}${nota ? `<small class="cl-ensino-nota"${attrNota}>${esc(nota)}</small>` : ''}</p>`
  }).join('')
  return `<aside class="cl-ensino-grupo" aria-label="Aparte do professor"><span class="cl-ensino-titulo">📘 Aparte do professor</span>${itens}</aside>`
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

const SUGESTAO_APRESENTACAO_GENERICA = /^(?:my name is|i['’]?m from|i am from|hello!?$|hi!?$|ich hei(?:ß|ss)e|ich komme aus|je m['’]appelle|je viens de)/i

function perguntaSobreObjeto(ficha: Ficha, obj: Ficha['objetos'][number]): Fala {
  const lang = ficha.lang
  if (lang === 'en') return { orig: `What is ${obj.orig}?`, rom: '', pt: `O que é ${obj.pt}?` }
  if (lang === 'de') return { orig: `Was ist ${obj.orig}?`, rom: '', pt: `O que é ${obj.pt}?` }
  if (lang === 'fr') return { orig: `C’est quoi, ${obj.orig} ?`, rom: '', pt: `O que é ${obj.pt}?` }
  if (lang === 'ja') return { orig: `${obj.orig}はなんですか？`, rom: `${obj.rom} wa nan desu ka?`, pt: `O que é ${obj.pt}?` }
  if (lang === 'zh') return { orig: `${obj.orig}是什么？`, rom: `${obj.rom} shì shénme?`, pt: `O que é ${obj.pt}?` }
  if (lang === 'arz' || lang === 'ar') return { orig: `إيه ${obj.orig}؟`, rom: `Eh ${obj.rom}?`, pt: `O que é ${obj.pt}?` }
  return { orig: `${obj.orig}?`, rom: obj.rom, pt: `${obj.pt}?` }
}

function sugestoesDoAssuntoDaFicha(ficha: Ficha): Fala[] {
  const out: Fala[] = []
  const vistos = new Set<string>()
  const add = (f: Fala | undefined) => {
    if (!f?.orig?.trim()) return
    const k = f.orig.trim().toLowerCase()
    if (vistos.has(k)) return
    vistos.add(k)
    out.push({ orig: f.orig.trim(), rom: f.rom ?? '', pt: f.pt ?? '' })
  }
  for (const op of ficha.oportunidades ?? []) {
    for (const alt of op.alternativas ?? []) add(alt)
  }
  for (const obj of ficha.objetos ?? []) add(perguntaSobreObjeto(ficha, obj))
  return out.slice(0, 3)
}

/**
 * Garante sugestões vinculadas ao assunto do morador quando o turno caiu no modo local sem sugestões temáticas
 * (evita exibir "My name is" / "I am from" no meio de uma conversa sobre o Book of Kells / monges).
 */
export function sugestoesParaExibir(ficha: Ficha, r: ResultadoTurno, entrada: string): Fala[] {
  const recebidas = (r.resposta.sugestoes ?? []).filter(s => s?.orig?.trim()).slice(0, 3)
  if (r.metricas.origem !== 'local') {
    if (recebidas.length >= 2) return recebidas
    return [...recebidas, ...sugestoesDoAssuntoDaFicha(ficha).filter(x => !recebidas.some(y => y.orig.toLowerCase() === x.orig.toLowerCase()))].slice(0, 3)
  }
  const limite = ehLimiteLocal(r, entrada)
  const temGenerica = recebidas.some(s => SUGESTAO_APRESENTACAO_GENERICA.test(s.orig.trim()))
  const temAssuntoNaFicha = (ficha.objetos?.length ?? 0) > 0 || (ficha.oportunidades?.length ?? 0) > 0
  if (temAssuntoNaFicha && (recebidas.length < 2 || (temGenerica && (limite || entrada.trim().length > 0)))) {
    const filtradas = recebidas.filter(s => !SUGESTAO_APRESENTACAO_GENERICA.test(s.orig.trim()))
    const doAssunto = sugestoesDoAssuntoDaFicha(ficha)
    const combinadas = [...filtradas, ...doAssunto.filter(x => !filtradas.some(y => y.orig.toLowerCase() === x.orig.toLowerCase()))]
    if (combinadas.length) return combinadas.slice(0, 3)
  }
  return recebidas
}

/** Rota jogável direta: `?cidade=freiburg&nivel=A1&conversa=lena&voz=1&teste=1`. Devolve null se o morador não tem ficha. */
export function rotaConversaDaUrl(busca: URLSearchParams, fichas: Record<string, unknown> | undefined): { npc: string; nivel: Level; voz: boolean; teste: boolean } | null {
  const npc = busca.get('conversa')
  if (!npc || !fichas || !Object.prototype.hasOwnProperty.call(fichas, npc)) return null
  const n = busca.get('nivel')
  const nivel = LEVELS.find(x => x === n) ?? 'A1'
  return { npc, nivel, voz: busca.get('voz') === '1', teste: busca.get('teste') === '1' }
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
  return `<form class="cl-form"><button type="button" class="cl-ajuda-btn alvo-toque" aria-expanded="false" aria-label="Ajuda para responder" title="Ajuda para responder">💡</button><input class="alvo-toque" name="t" autocomplete="off" maxlength="300" placeholder="${placeholderDe(lang)}" lang="${esc(lang)}"${rtlAttr(lang)}>
        ${renderBotaoTraduzirHtml()}
        ${renderVozHtml({ prefixo: 'cl', lang, idioma: voz.idioma, suportado: voz.suportado })}
        <button type="submit" class="alvo-toque" aria-label="enviar">➤</button></form>`
}

/** Bloco retrátil "💬 Perguntar sobre a cidade" (mesma UI do diálogo clássico). Função pura. */
export function renderPerguntarCidadeHtml(view: NpcAskView, aberto = false): string {
  return `<details class="cl-perguntar"${aberto ? ' open' : ''}>
        <summary class="alvo-toque">💬 Perguntar sobre a cidade</summary>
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

function bateSugestao(lang: string, entrada: string, sugestoes: readonly Fala[]): boolean {
  const n = normalizar(lang, entrada)
  if (!n) return false
  return sugestoes.some(s => {
    const sn = normalizar(lang, s.orig)
    return Boolean(sn && (sn === n || n === sn))
  })
}

export function renderFala(f: Fala, c: Camadas, lang: string): string {
  return `<span class="cl-orig" lang="${esc(lang)}"${rtlAttr(lang)}${c.orig ? '' : ' hidden'}>${esc(f.orig)}</span>`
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

/** Transporte real da tela, separado do DOM para o teste HTTP ponta a ponta. */
export function criarTransporteTurno(
  d: Pick<DepsConversaLivre, 'conta' | 'fichas' | 'percurso' | 'itens'>,
  f: typeof fetch,
  opts: { apiBase?: string; semRede?: () => boolean } = {},
) {
  const conta = d.conta
  const api = (opts.apiBase ?? '/jogo/api').replace(/\/+$/, '')
  const semRede = opts.semRede ?? (() => false)
  /** Turno com a voz que o servidor preparou (`voz`) e cancelamento (`sinal`); abortado = null (sem cair no local). */
  async function turnoCompleto(ped: PedidoTurnoVoz, sinal?: AbortSignal): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno }>
  async function turnoCompleto(ped: PedidoTurnoVoz, sinal: AbortSignal | undefined, abortavel: true): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno } | null>
  async function turnoCompleto(ped: PedidoTurnoVoz, sinal?: AbortSignal, _abortavel?: true): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno } | null> {
    let motivoLocal: MotivoLocal = 'rede'
    let detalheLocal = 'sem-resposta'

    const tentarServidor = async (): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno } | null> => {
      if (semRede()) {
        motivoLocal = 'rede'
        detalheLocal = 'sem-rede'
        return null
      }
      // Houve turno sem rede: antes do próximo, a memória do morador feita aqui sobe para a conta.
      if (!conta.contaId() || conta.temPartidaParaSubir() || conta.erroSinc()) {
        const conectou = await conta.conectar()
        if (sinal?.aborted) return null
        if (!conectou) {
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
            : msg === 'tempo esgotado'
              ? 'timeout'
              : 'erro-transporte'
          if (detalheLocal === 'sem-rede' || detalheLocal === 'timeout') break
          continue
        }
        if (sinal?.aborted) return null
        if (ehRedirectResposta(r)) {
          motivoLocal = 'sessao'
          detalheLocal = r.type === 'opaqueredirect' ? 'redirect-sessao' : `http-${r.status}`
          break
        }
        if (r.status === 401) {
          motivoLocal = 'sessao'
          detalheLocal = 'http-401'
          const reconectou = await conta.conectar()
          if (sinal?.aborted) return null
          if (!reconectou) {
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
          break
        }
        if (r.ok) {
          const b = await r.json().catch(() => null) as { resultado?: ResultadoTurno; voz?: VozDoTurno } | null
          if (sinal?.aborted) return null
          if (!b?.resultado?.resposta || !b.resultado.metricas) {
            motivoLocal = 'servidor'
            detalheLocal = 'resposta-invalida'
            break
          }
          if (b.resultado.metricas.origem === 'local') {
            const m = b.resultado.metricas as MetricasComMotivo
            if (!m.motivoLocal) m.motivoLocal = 'provedor'
            if (!m.detalheLocal) m.detalheLocal = 'modelo-indisponivel'
          }
          // A conta já guardou o turno; o aparelho atualiza o espelho (índice e livro) para o Caderno ver na hora.
          // O primeiro HTTP pode ter chegado à conta e perdido a resposta. O espelho deduplica por evidência.
          conta.espelhar(b.resultado.evidencias)
          return { resultado: b.resultado, ...(b.voz ? { voz: b.voz } : {}) }
        }
        const falha = classificarFalhaHttp(r)
        motivoLocal = falha.motivo
        detalheLocal = falha.detalhe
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
      detalheLocal = msg === 'tempo esgotado' ? 'timeout' : semRede() || msg === 'sem rede' ? 'sem-rede' : 'erro-transporte'
    }
    if (sinal?.aborted) return null
    // Sem servidor: conversa local na partida do aparelho; as evidências entram na fila de envio e as relações
    // se juntam à conta na próxima conexão.
    conta.inicioTurnoLocal()
    try {
      const res = await processarTurno(conta.partida(), ped, { fichas: d.fichas, percurso: d.percurso, itens: d.itens, agora: Date.now(), modelo: async () => null })
      const metricas = { ...res.metricas, motivoLocal, detalheLocal } as MetricasComMotivo
      const resultado: ResultadoTurno = { ...res, metricas }
      conta.enfileirar(res.evidencias)
      conta.salvar()
      return { resultado }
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
  pedido: (entrada: string, falado: boolean, turno: string) => PedidoTurno,
  transporte: ReturnType<typeof criarTransporteTurno>,
) {
  return async (entrada: string, o: OpcoesEnvio) => {
    const ped: PedidoTurno = { ...pedido(entrada, o.canal === 'fala', o.turno), modoVoz: true, ...(o.interrompeu ? { interrompeu: o.interrompeu } : {}) }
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
        ${d.voz && fabricaVoz ? '<button type="button" class="cl-continua alvo-toque" aria-pressed="false" aria-label="Conversa contínua: quando o morador termina de falar, o microfone abre sozinho" title="Conversa contínua: quando o morador termina de falar, o microfone abre sozinho">🎧</button>' : ''}
        <button type="button" class="cl-caderno-btn alvo-toque" aria-expanded="false" aria-label="Caderno: o que aprendi, viagem e prova, outro aparelho">📒</button>
        <button type="button" class="cl-expandir alvo-toque" aria-expanded="false" aria-label="Expandir conversa para tela cheia" title="Expandir conversa para tela cheia">▲</button>
        <button type="button" class="cl-fechar alvo-toque" aria-label="Sair da conversa (Esc)">✕</button></header>
      <div class="cl-caderno" data-subpainel="caderno" hidden></div>
      <div class="cl-teste" hidden></div>
      <div class="cl-cidade" data-subpainel="cidade" hidden></div>
      <div class="cl-voz-slot"></div>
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
    const vv = typeof visualViewport === 'undefined' ? null : visualViewport
    const ajustarViewport = () => {
      if (!vv) return
      const altura = Math.round(vv.height)
      const fundo = typeof window !== 'undefined' ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0
      raiz.style.setProperty('--cl-altura', `${altura}px`)
      raiz.style.setProperty('--cl-topo', `${Math.round(vv.offsetTop)}px`)
      raiz.style.setProperty('--cl-fundo', `${fundo}px`)
    }
    ajustarViewport()
    vv?.addEventListener('resize', ajustarViewport)
    vv?.addEventListener('scroll', ajustarViewport)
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
    let sugestoes: Fala[] = []
    let sugestoesVistasNoTurno = false
    let subpainel: SubpainelConversa = 'nenhum'
    let expandida = false
    let ocupado = false
    let abrindo = true
    const acTela = new AbortController()
    const vozSlot = raiz.querySelector('.cl-voz-slot') as HTMLElement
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
    let vozFalaCtrl: EntradaVoz | null = null
    let vozCidadeCtrl: EntradaVoz | null = null

    interface PerguntaPendente {
      texto: string
      falado: boolean
      turnoAnterior: string
      blocoAviso: HTMLElement
      balaoJogador: HTMLElement | null
      falaAviso: string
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

    const aplicarCamadas = () => {
      raiz.querySelectorAll<HTMLElement>('.cl-orig').forEach(e => { e.hidden = !camadas.orig })
      raiz.querySelectorAll<HTMLElement>('.cl-rom').forEach(e => { e.hidden = !camadas.rom })
      raiz.querySelectorAll<HTMLElement>('.cl-pt').forEach(e => { e.hidden = !camadas.pt })
      raiz.querySelectorAll<HTMLButtonElement>('[data-cam]').forEach(b => b.setAttribute('aria-pressed', String(camadas[b.dataset.cam as keyof Camadas])))
    }
    raiz.querySelectorAll<HTMLButtonElement>('[data-cam]').forEach(b => b.onclick = () => {
      const k = b.dataset.cam as keyof Camadas
      camadas = { ...camadas, [k]: !camadas[k] }
      if (!camadas.orig && !(camadas.rom && temRomanizacao(ficha.lang)) && !camadas.pt) camadas.orig = true
      gravar(CHAVE_CAMADAS, JSON.stringify(camadas))
      aplicarCamadas()
    })

    btnExpandir.onclick = () => {
      expandida = !expandida
      raiz.classList.toggle('cl-expandida', expandida)
      btnExpandir.setAttribute('aria-expanded', String(expandida))
      btnExpandir.textContent = expandida ? '▼' : '▲'
      btnExpandir.setAttribute('aria-label', expandida ? 'Recolher conversa para folha de baixo' : 'Expandir conversa para tela cheia')
    }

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
      const mostrarA1 = subpainel === 'nenhum' && d.nivel() === 'A1' && sugestoes.length > 0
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
          <strong>💡 Ajuda para responder</strong>
          <button type="button" class="cl-subpainel-fechar alvo-toque" aria-label="Fechar ajuda">✕</button>
        </div>
        <div class="cl-sugestoes">${sugHtml}</div>
        ${consulta ? '<button type="button" class="cl-abrir-cidade alvo-toque">💬 Perguntar sobre a cidade</button>' : ''}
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
          <strong>💬 Perguntar sobre a cidade</strong>
          <div class="cl-subpainel-acoes">
            <button type="button" class="cl-voltar-ajuda alvo-toque" aria-label="Voltar para ajuda" title="Voltar para ajuda">💡</button>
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
          <strong>📒 Caderno</strong>
          <button type="button" class="cl-subpainel-fechar alvo-toque" aria-label="Fechar caderno">✕</button>
        </div>` + htmlCaderno(ficha.lang)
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

    const definirSubpainel = (alvo: SubpainelConversa) => {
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
      const ea = ajudas.estado()
      if (alvo === 'ajuda' && !ea.painel) ajudas.alternarPainel()
      else if (alvo !== 'ajuda' && ea.painel) ajudas.fecharPainel()
      if (alvo !== 'nenhum' && ea.tradutor.aberto) ajudas.fecharTradutor()
      if (alvo === 'ajuda') desenharAjuda()
      else if (alvo === 'cidade') desenharCidade()
      else if (alvo === 'caderno') desenharCaderno()
      atualizarChips()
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

    const mostrar = (
      r: ResultadoTurno,
      opts: {
        voz?: VozDoTurno
        falarAgora?: boolean
        entrada?: string
        falado?: boolean
        enviadoEm?: number
        porSugestao?: boolean
        substituirBloco?: HTMLElement | null
        balaoJogador?: HTMLElement | null
      } = {},
    ) => {
      const rp = r.resposta
      const motivo = motivoLocalDe(r.metricas)
      const detalhe = detalheLocalDe(r.metricas)
      const entrada = opts.entrada ?? ''
      const limite = ehLimiteLocal(r, entrada)
      const bloco = document.createElement('div')
      bloco.className = 'cl-npc'
      bloco.dataset.turno = r.turno
      bloco.dataset.origem = r.metricas.origem
      if (motivo) bloco.dataset.motivoLocal = motivo
      if (detalhe) bloco.dataset.detalheLocal = detalhe
      if (limite) bloco.dataset.limiteLocal = 'true'

      bloco.innerHTML = rp.fala.map((x, i) => renderBalaoHtml(x, camadas, ficha.lang, i)).join('')
        + rp.reformulacao.map(x => `<p class="cl-reform" title="forma natural do que você disse">↺ ${renderFala(x, camadas, ficha.lang)}</p>`).join('')
        + rp.correcao.map(c => `<p class="cl-correcao">✎ <s>${esc(c.disse)}</s> → ${renderFala(c.natural, { ...camadas, orig: true }, ficha.lang)}<small>${esc(c.porque)}</small></p>`).join('')
        + r.erros.acertou.map(e => `<p class="cl-evento">✓ acertou sozinho: ${esc(e.natural.orig)}</p>`).join('')
        + renderEnsinoHtml(rp.ensino, camadas, ficha.lang)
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

      if (limite) {
        const btnRetomar = bloco.querySelector<HTMLButtonElement>('.cl-retomar-btn')
        const btnEditar = bloco.querySelector<HTMLButtonElement>('.cl-editar-btn')
        if (btnRetomar) {
          btnRetomar.onclick = () => {
            void enviar(entrada, { falado: Boolean(opts.falado), retomar: true })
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
          turnoAnterior: r.turno,
          blocoAviso: bloco,
          balaoJogador: opts.balaoJogador ?? null,
          falaAviso: rp.fala.map(x => x.orig).join(' '),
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
      sugestoes = sugestoesParaExibir(ficha, r, entrada)
      sugestoesVistasNoTurno = false
      if (rp.fala.length && !limite) {
        const sep = ehLatino(ficha.lang) ? ' ' : ''
        ultimaFala = { orig: rp.fala.map(x => x.orig).join(sep), rom: rp.fala.map(x => x.rom).filter(Boolean).join(' '), pt: rp.fala.map(x => x.pt).join(' ') }
        historico.push({ quem: 'npc', texto: ultimaFala.orig })
        if (historico.length > 8) historico.splice(0, historico.length - 8)
      }
      if (subpainel === 'ajuda') definirSubpainel('nenhum')
      else atualizarChips()
      atualizarAvisoOffline(offlineEl, r.metricas.origem, motivo ?? undefined)
      atualizarStatusTurno(status, r.metricas.origem, motivo, rp.acao)
      const aviso = d.aoResultado(r, ficha, { entrada, canal: opts.falado ? 'fala' : 'escrita', ...(opts.porSugestao ? { porSugestao: true } : {}) })
      if (aviso) { const p = document.createElement('p'); p.className = 'cl-evento'; p.textContent = aviso; bloco.append(p) }
      // Rola somente depois de atualizar chips, selo e rodapé para que o último balão fique visível na área real de .cl-falas.
      if (limite && typeof bloco.offsetHeight === 'number' && typeof falas.clientHeight === 'number' && falas.clientHeight > 0 && bloco.offsetHeight > falas.clientHeight) {
        falas.scrollTop = Math.max(0, (bloco.offsetTop ?? 0) - (falas.offsetTop ?? 0) - 4)
      } else {
        falas.scrollTop = falas.scrollHeight
      }
    }

    /** Sugestões do morador que alguma ajuda pôs à vista neste turno (o servidor trata como apoio, não autonomia). */
    const sugestoesExpostas = (a?: AjudasDoTurno): Fala[] => !a?.exposicoes.length ? [] : sugestoes.filter(sg =>
      a.exposicoes.some(e => e.texto.length >= 2 && (sg.orig.includes(e.texto) || e.texto.includes(sg.orig))))

    const mostradasAgora = (): Fala[] => (sugestoesVistasNoTurno ? sugestoes : [])

    // Modalidade real do turno: a frase que o 🎤 transcreveu foi falada; a digitada, escrita.
    let veioDaVoz = false
    /** `concl`: id do turno (modo voz) ou o que as ajudas deixaram neste turno (exposições e intenções consultadas). */
    const pedido = (
      entrada: string,
      falado = false,
      concl?: string | { turno?: string; ajudasDoTurno?: AjudasDoTurno },
      sugestoesMostradasOverride?: Fala[],
    ): PedidoTurnoVoz => {
      const info = typeof concl === 'string' ? { turno: concl } : concl
      const emModoVoz = Boolean(sessao?.ativa() || (!entrada && opcoes.voz))
      const sugMostradas = sugestoesMostradasOverride
        ?? [...new Set([...sugestoesExpostas(info?.ajudasDoTurno), ...mostradasAgora()])]
      return {
        turno: info?.turno ?? novoTurno(), cidade: ficha.cidade, npc: ficha.id, entrada, nivel: d.nivel(), hora: d.hora(), tJogo: d.tJogo(),
        dinheiro: d.dinheiro(), missao: d.missao(ficha.id), revisar: d.revisar(ficha.lang),
        camadas: { rom: camadas.rom && temRomanizacao(ficha.lang), pt: camadas.pt }, sugestoesMostradas: sugMostradas,
        ...(falado ? { canal: 'fala' as const } : {}),
        ...(emModoVoz ? { modoVoz: true } : {}),
        ...(info?.ajudasDoTurno ? { ajudasDoTurno: info.ajudasDoTurno } : {}),
        enredo: d.enredo?.(ficha.id) ?? '', assuntos: d.assuntos?.(ficha.id) ?? [],
        // Modo texto com som ligado (fora da sessão de voz contínua): o servidor adianta o áudio das falas.
        ...(voz && !voz.mudo() && camadas.orig && !emModoVoz ? { voz: true } : {}),
      }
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
        aoResposta: rv => mostrar(rv.dados, { voz: rv.voz, falarAgora: false, entrada: ultimaEntradaVoz, falado: ultimoCanalVoz === 'fala' }),
        aoEscuta: evs => conta.espelhar(evs),
        aoTranscricao: t => { ultimaEntradaVoz = t; ultimoCanalVoz = 'fala'; historico.push({ quem: 'jogador', texto: t }); meuBalao(t) },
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
      opts: { falado?: boolean; sugestaoTocada?: Fala; retomar?: boolean } = {},
    ) => {
      const t = textoBruto.trim()
      if (!t) return
      const falado = Boolean(opts.falado)
      const sugMostradas = opts.sugestaoTocada
        ? [opts.sugestaoTocada, ...sugestoes.filter(x => x !== opts.sugestaoTocada)].slice(0, 3)
        : mostradasAgora()
      const assistida = Boolean(opts.sugestaoTocada) || bateSugestao(ficha.lang, t, sugMostradas)

      if (sessao?.ativa() && !sessao.pronta()) sessao.encerrar()
      if (sessao?.ativa()) {
        // modo voz: o texto digitado (ou o chip tocado) corta o que estiver tocando e vira UM turno da sessão
        ajudas.concluirTurno(t)
        if (subpainel === 'ajuda') definirSubpainel('nenhum')
        chipsEl.hidden = true
        ultimaEntradaVoz = t
        ultimoCanalVoz = falado ? 'fala' : 'escrita'
        historico.push({ quem: 'jogador', texto: t })
        meuBalao(t)
        if (!opts.sugestaoTocada) input.value = ''
        void sessao.enviarTexto(t)
        return
      }
      if (ocupado) return

      const alvoRetomada = pendente && (opts.retomar || normalizarComparacao(t) === normalizarComparacao(pendente.texto))
        ? pendente
        : null

      // Enviar é um gesto do jogador: destrava o áudio (iPhone) e corta na hora o que o morador ainda dizia.
      voz?.destravar()
      const corte = voz?.parar() ?? null
      const enviadoEm = performance.now()
      if (d.medir && corte !== null) medida(`✂ fala do morador cortada em ${corte.toFixed(1)} ms`)
      ocupado = true
      const concl = ajudas.concluirTurno(t)
      const porSugestao = assistida || bateSugestao(ficha.lang, t, sugestoesExpostas(concl?.ajudasDoTurno))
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
        const ped = pedido(t, falado, { ...concl, turno: turnoIdEnvio }, sugMostradas)
        const x = await turnoCompleto(ped, acTela.signal, true)
        if (x && aberta && el === raiz) {
          mostrar(x.resultado, {
            voz: x.voz,
            entrada: t,
            falado,
            enviadoEm,
            porSugestao,
            substituirBloco: alvoRetomada?.blocoAviso ?? null,
            balaoJogador,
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
      veioDaVoz = false
      await enviar(t, { falado })
    })
    // 🎤 na fala livre: a transcrição vai para o campo e é enviada como um turno normal
    const vozFala = ligarVozEm(formEl, 'cl', {
      fabrica: fabricaVoz,
      lang: () => ficha.lang,
      estado: vozEstado,
      // Abrir o microfone corta o morador: senão o aparelho ouviria a própria fala dele.
      pararAudio: () => { sessao?.encerrar(); vozCidadeCtrl?.parar(); d.pararAudio?.(); voz?.destravar(); voz?.parar(); tocador.parar(); pararAmostra() },
      aoTexto: texto => { input.value = texto; veioDaVoz = true; formEl.requestSubmit() },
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
      el?.remove(); el = null; d.aoFechar()
    }
    raiz.querySelector<HTMLButtonElement>('.cl-fechar')!.onclick = fechar
    // Esc fecha primeiro o tradutor, depois o sub-painel aberto e só então a conversa.
    raiz.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      const ea = ajudas.estado()
      if (ea.tradutor.aberto) { ajudas.fecharTradutor(); btnTraduzir?.focus() }
      else if (subpainel !== 'nenhum') { definirSubpainel('nenhum') }
      else if (ea.painel) { ajudas.fecharPainel(); btnAjuda.focus() }
      else fechar()
    })
    fecharAtual = fechar

    status.textContent = 'preparando a saudação…'
    ocupado = true
    try {
      const x = await turnoCompleto(pedido(''), acTela.signal, true)
      if (!x || !aberta || el !== raiz) return true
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
    return `<h3>📒 Caderno</h3>
      <p>${n.visto} vistos · ${n.entendido} entendidos · ${n.recuperado} ditos sozinho · ${n.reutilizado} reutilizados com outra pessoa</p>
      <h4>Percurso</h4><ul>${c.unidades.map(u => li(`${u.estado === 'feita' ? '✓' : u.estado === 'em curso' ? '✱' : u.estado === 'dispensada' ? '⤼' : '○'} ${esc(u.titulo)} <small>${u.nivel}</small>`)).join('')}</ul>
      ${c.erros.length ? `<h4>Meus erros (voltam até eu acertar)</h4><ul>${c.erros.map(e => li(`${esc(e.natural)} <small>${esc(e.pt)} · errei ${e.vezes}x, acertei ${e.acertos}x · ${esc(e.porque)}</small>`)).join('')}</ul>` : ''}
      ${c.lacunas.length ? `<h4>Ainda falta</h4><ul>${c.lacunas.map(l => li(`${esc(l.titulo)} <small>${esc(l.porque)}</small>`)).join('')}</ul>` : ''}
      <h4>Viagem</h4><p>${c.viagem.recuperados} de ${c.viagem.total} situações de viagem já ditas sozinho.${c.viagem.faltam.length ? ` Próximas: ${c.viagem.faltam.map(esc).join(' · ')}` : ''}</p>
      <h4>Prova</h4><ul>${c.prova.map(p => li(`${esc(p.exame)} · ${esc(p.secao)}: ${p.recuperados}/${p.total} ditos, ${p.vistos} vistos${p.interpretacao ? ' <small>(associação nossa)</small>' : ''}`)).join('')}</ul>
      <h4>Fora do chat</h4><ul>${c.foraDoChat.map(f => li(`${esc(f.titulo)} <small>${esc(f.como)}</small>`)).join('')}</ul>
      <h4>📱 Outro aparelho</h4>
      <button type="button" class="cl-ap-gerar alvo-toque">Gerar código para o outro aparelho</button>
      <form class="cl-ap-form"><input maxlength="8" placeholder="tenho um código" autocomplete="off"><button type="submit" class="alvo-toque">ligar</button></form>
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
