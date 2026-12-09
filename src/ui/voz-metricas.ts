// Telemetria da conversa por voz (#678): o que o jogador mede no próprio celular, turno a turno, em ms.
// Modelo puro (sem DOM) + renderizador HTML do painel "⏱️ Teste". Nada aqui toca áudio nem rede.
// Distinção que importa: `fimFalaParaBytesMs` é quando os bytes do 1º áudio CHEGARAM; `fimFalaParaInicioReproducaoMs`
// é quando o som COMEÇOU a sair (start() disparado e confirmado pelo relógio do AudioContext + latência de saída).
import { esc } from './vocab.ts'

export type PerfilAudio = 'alto-falante' | 'fone'
export type OrigemStt = 'servidor' | 'navegador' | 'texto'
export type OrigemAudio = 'tts' | 'texto'
/** De onde se mede a 1ª resposta: fim da fala do jogador, o toque que abriu a voz, ou o envio de texto digitado. */
export type AncoraTurno = 'fim-fala' | 'toque' | 'envio-texto'

export interface MetricaTurnoVoz {
  turnoNumero: number
  turnoId: string
  npc: string
  perfilAudio: PerfilAudio
  interrompeuAnterior: boolean
  origemStt: OrigemStt
  origemModelo: string
  origemAudio: OrigemAudio
  ancora: AncoraTurno
  /** Métrica principal 1: fim da fala → início REAL da reprodução do 1º áudio do NPC. */
  fimFalaParaInicioReproducaoMs?: number
  /** Fim da fala → bytes do 1º áudio recebidos (não é reprodução). */
  fimFalaParaBytesMs?: number
  /** Métrica principal 2: começo da interrupção (1º quadro de voz) → corte efetivo da reprodução. */
  inicioInterrupcaoParaCorteMs?: number
  baloesCortados?: number
  /** Sempre falso: o balão cortado e os seguintes nunca entram como ouvidos. */
  parteCortadaRegistradaComoOuvida: false
  indicesOuvidos?: number[]
  // Tempos intermediários
  deteccaoFimFalaMs?: number
  transcricaoMs?: number
  /** Ida e volta do turno ao servidor (modelo + rede). */
  opusMs?: number
  /** Latência que o próprio servidor reportou para o modelo. */
  opusServidorMs?: number
  ttsTtfbMs?: number
  ttsTotalMs?: number
  /** Bytes recebidos → som saindo (decodificar + agendar + latência de saída). */
  decodeEStartMs?: number
  ttsCache?: string
  voiceId?: string
  modeloTts?: string
  /** Maior razão microfone/saída do NPC vista sem confirmar voz (diagnóstico do anti-eco). */
  ecoRazaoMax?: number
  nota?: string
}

/** Arredonda para ms inteiros (o painel e o relatório não fingem precisão de sub-milissegundo). */
export const ms = (v: number | undefined): number | undefined => (v === undefined || !Number.isFinite(v) ? undefined : Math.round(v))

export function criarTelemetria() {
  const turnos: MetricaTurnoVoz[] = []
  return {
    /** Insere ou atualiza (mesmo turnoId) — as marcas chegam aos poucos durante o turno. */
    registrar(m: MetricaTurnoVoz) {
      const i = turnos.findIndex(t => t.turnoId === m.turnoId)
      if (i >= 0) turnos[i] = { ...turnos[i], ...m }
      else turnos.push({ ...m })
    },
    lista: (): readonly MetricaTurnoVoz[] => turnos,
    ultimo: (): MetricaTurnoVoz | undefined => turnos[turnos.length - 1],
    limpar() { turnos.length = 0 },
    relatorio(ambiente = ''): string { return relatorioTexto(turnos, ambiente) },
  }
}
export type Telemetria = ReturnType<typeof criarTelemetria>

const fmt = (v: number | undefined) => (v === undefined ? '—' : `${Math.round(v)}`)

/** Relatório para colar (texto curto + JSON completo). */
export function relatorioTexto(turnos: readonly MetricaTurnoVoz[], ambiente = ''): string {
  const linhas = turnos.map(t => `#${t.turnoNumero} ${t.npc} [${t.perfilAudio}] ${t.ancora === 'toque' ? 'toque' : t.ancora === 'envio-texto' ? 'envio' : 'fim'}→som estimado ${fmt(t.fimFalaParaInicioReproducaoMs)} ms (bytes ${fmt(t.fimFalaParaBytesMs)})`
    + ` · det ${fmt(t.deteccaoFimFalaMs)} · stt ${fmt(t.transcricaoMs)} (${t.origemStt}) · opus ${fmt(t.opusMs)} (servidor ${fmt(t.opusServidorMs)}) · tts ttfb ${fmt(t.ttsTtfbMs)}/total ${fmt(t.ttsTotalMs)} · dec+start ${fmt(t.decodeEStartMs)}`
    + (t.inicioInterrupcaoParaCorteMs !== undefined ? ` · INTERROMPIDO: início→corte ${fmt(t.inicioInterrupcaoParaCorteMs)} ms, ${t.baloesCortados ?? 0} balão(ões) cortado(s)` : '')
    + (t.origemAudio === 'texto' ? ' · só texto' : ''))
  return [`Conversa por voz — relatório${ambiente ? ` (${ambiente})` : ''}`, ...linhas, '', JSON.stringify(turnos, null, 1)].join('\n')
}

export interface Morador { id: string; nome: string; destaque?: boolean }
export interface CandidataVoz { idx: number; nome: string; voiceId?: string; escolhida?: boolean; nota?: string }
export interface VozesNpc { npc: string; cidade?: string; status?: string; pendencia?: string; nome: string; candidatas: CandidataVoz[]; roteirizado?: string }

/** Lê a lista de `/conversa/vozes` de forma tolerante (o servidor pode mandar `vozes` como lista ou mapa). */
export function normalizarVozes(json: unknown): VozesNpc[] {
  const j = (json ?? {}) as Record<string, unknown>
  const bruto = (j.vozes ?? j.npcs ?? j.lista ?? []) as unknown
  const entradas: [string, Record<string, unknown>][] = Array.isArray(bruto)
    ? bruto.map(v => [String((v as Record<string, unknown>).npc ?? (v as Record<string, unknown>).id ?? ''), v as Record<string, unknown>])
    : Object.entries(bruto as Record<string, Record<string, unknown>>)
  return entradas.filter(([id]) => id).map(([npc, v]) => {
    const cands = (Array.isArray(v.candidatas) ? v.candidatas : []) as Record<string, unknown>[]
    const escolhida = String(v.voiceId ?? v.voice_id ?? '')
    return {
      npc, nome: String(v.nomeNpc ?? v.nome ?? npc),
      ...(typeof v.cidade === 'string' ? { cidade: v.cidade } : {}),
      ...(typeof v.status === 'string' ? { status: v.status } : {}),
      ...(typeof v.pendencia === 'string' ? { pendencia: v.pendencia } : {}),
      candidatas: cands.map((c, i) => ({
        idx: typeof c.idx === 'number' ? c.idx : i,
        nome: String(c.nome ?? c.name ?? `candidata ${i + 1}`),
        voiceId: c.voiceId === undefined ? undefined : String(c.voiceId),
        escolhida: Boolean(c.escolhida) || (escolhida !== '' && String(c.voiceId ?? '') === escolhida),
        nota: c.observacao === undefined && c.nota === undefined ? undefined : String(c.observacao ?? c.nota),
      })),
      roteirizado: typeof v.continuidadeClipe === 'string' && v.continuidadeClipe.startsWith('public/voz/') ? '/jogo/' + v.continuidadeClipe.slice('public/'.length) : typeof v.roteirizado === 'string' ? v.roteirizado : typeof v.clipeRoteirizado === 'string' ? v.clipeRoteirizado : undefined,
    }
  })
}

export interface ViewPainelTeste {
  turnos: readonly MetricaTurnoVoz[]
  perfil: PerfilAudio
  pausaMs: number
  npcAtual: string
  moradores: readonly Morador[]
  /** null = ainda carregando / indisponível */
  vozes: readonly VozesNpc[] | null
  cidade: string
  msg?: string
}

export const PAUSAS_APRENDIZ = [1000, 1500, 2000] as const

/** Painel "⏱️ Teste" (compacto, legível no iPhone). Função pura. */
export function renderPainelTesteHtml(v: ViewPainelTeste): string {
  const u = v.turnos[v.turnos.length - 1]
  const resumo = u
    ? `<p class="vt-resumo"><b>Último turno #${u.turnoNumero}</b> · ${u.ancora === 'toque' ? 'toque' : u.ancora === 'envio-texto' ? 'envio de texto' : 'fim da fala'} → início estimado do som <b class="vt-num">${fmt(u.fimFalaParaInicioReproducaoMs)} ms</b>
        <small>(bytes chegaram em ${fmt(u.fimFalaParaBytesMs)} ms${u.ancora !== 'fim-fala' ? `, medido do ${u.ancora === 'toque' ? 'toque' : 'envio do texto'}` : ''})</small>
        ${u.inicioInterrupcaoParaCorteMs !== undefined ? `<br>interrupção → corte <b class="vt-num">${fmt(u.inicioInterrupcaoParaCorteMs)} ms</b> · ${u.baloesCortados ?? 0} balão(ões) cortado(s), não contados como ouvidos` : ''}</p>`
    : '<p class="vt-resumo">Toque em 🎙️ e fale. Os tempos aparecem aqui a cada turno.</p>'
  const linha = (t: MetricaTurnoVoz) => `<tr${t.inicioInterrupcaoParaCorteMs !== undefined ? ' class="vt-int"' : ''}>
      <td>${t.turnoNumero}${t.interrompeuAnterior ? '↯' : ''}</td><td>${fmt(t.fimFalaParaInicioReproducaoMs)}</td><td>${fmt(t.fimFalaParaBytesMs)}</td>
      <td>${fmt(t.deteccaoFimFalaMs)}</td><td>${fmt(t.transcricaoMs)}<small>${esc(t.origemStt[0])}</small></td><td>${fmt(t.opusMs)}</td>
      <td>${fmt(t.ttsTtfbMs)}/${fmt(t.ttsTotalMs)}${t.ttsCache ? `<small>${esc(t.ttsCache)}</small>` : ''}</td><td>${fmt(t.decodeEStartMs)}</td>
      <td>${t.inicioInterrupcaoParaCorteMs !== undefined ? `${fmt(t.inicioInterrupcaoParaCorteMs)} (${t.baloesCortados ?? 0})` : '—'}</td><td>${t.origemAudio === 'tts' ? '🔊' : '📝'}</td></tr>`
  const tabela = v.turnos.length ? `<div class="vt-tabela"><table>
      <thead><tr><th>#</th><th title="fim da fala → início da reprodução">→som</th><th title="fim da fala → bytes recebidos">→bytes</th><th title="detecção do fim da fala">det</th>
      <th title="transcrição (s=servidor, n=navegador)">stt</th><th title="modelo + rede">opus</th><th title="TTS: 1º byte / total">tts</th><th title="decodificar + start">dec</th>
      <th title="interrupção → corte (balões cortados)">corte</th><th></th></tr></thead>
      <tbody>${v.turnos.map(linha).join('')}</tbody></table></div>` : ''
  const perfis: [PerfilAudio, string][] = [['alto-falante', '🔈 Alto-falante'], ['fone', '🎧 Fone']]
  const seletorPerfil = `<div class="vt-grupo" role="group" aria-label="saída de áudio">${perfis.map(([p, r]) => `<button type="button" class="alvo-toque" data-vt-perfil="${p}" aria-pressed="${v.perfil === p}">${r}</button>`).join('')}</div>`
  const seletorPausa = `<div class="vt-grupo" role="group" aria-label="pausa de aprendiz">⏸ ${PAUSAS_APRENDIZ.map(p => `<button type="button" class="alvo-toque" data-vt-pausa="${p}" aria-pressed="${v.pausaMs === p}">${(p / 1000).toFixed(1).replace('.', ',')}s</button>`).join('')}</div>`
  const moradores = `<div class="vt-grupo vt-moradores" role="group" aria-label="trocar de morador">${v.moradores.map(m => `<button type="button" class="alvo-toque${m.destaque ? ' vt-destaque' : ''}" data-vt-npc="${esc(m.id)}" aria-pressed="${m.id === v.npcAtual}">${esc(m.nome)}</button>`).join('')}</div>`
  const amostras = v.vozes === null
    ? '<p class="vt-msg">Amostras de voz indisponíveis agora.</p>'
    : v.vozes.length === 0 ? '<p class="vt-msg">Nenhuma voz cadastrada nesta cidade.</p>'
    : v.vozes.map(n => `<div class="vt-vozes-npc"><b>${esc(n.nome)}${n.cidade && n.cidade !== v.cidade ? ` (${esc(n.cidade)})` : ''}</b>${n.status && n.status !== 'confirmada' ? `<small title="${esc(n.pendencia ?? '')}"> · ${esc(n.status.replaceAll('_', ' '))}</small>` : ''}${n.candidatas.map(c => `<button type="button" class="alvo-toque${c.escolhida ? ' vt-escolhida' : ''}" data-vt-amostra="${esc(n.npc)}" data-vt-cand="${c.idx}" data-vt-cidade="${esc(n.cidade ?? v.cidade)}" title="${esc(c.nota ?? '')}">▶ ${esc(c.nome)}${c.escolhida ? ' ✓' : ''}</button>`).join('')}${n.roteirizado ? `<button type="button" class="alvo-toque" data-vt-roteiro="${esc(n.roteirizado)}">▶ clipe roteirizado</button>` : ''}</div>`).join('')
  return `<div class="vt">
    ${resumo}
    ${seletorPerfil}${seletorPausa}
    ${tabela}
    <div class="vt-acoes"><button type="button" class="alvo-toque" data-vt-copiar>📋 Copiar relatório</button><span class="vt-msg" role="status">${esc(v.msg ?? '')}</span></div>
    ${moradores}
    <details class="vt-amostras"${v.npcAtual === 'lena' || v.npcAtual === 'hug' ? ' open' : ''}><summary class="alvo-toque">🎧 Amostras de voz</summary>${amostras}</details>
  </div>`
}

/** Moradores da cidade para a troca rápida; Lena e Frau Hug primeiro e destacados (1º teste em Freiburg). */
export function moradoresParaTeste(fichas: Record<string, { id: string; nome: string }>): Morador[] {
  const destaque = ['lena', 'hug']
  return Object.values(fichas)
    .map(f => ({ id: f.id, nome: f.nome, destaque: destaque.includes(f.id) }))
    .sort((a, b) => Number(b.destaque) - Number(a.destaque) || (destaque.indexOf(a.id) - destaque.indexOf(b.id)))
}
