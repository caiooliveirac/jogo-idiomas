// Destaques do Guia (#612): o que o Guia pode apontar no jogo (mapa, missão, objeto, controle do HUD) e a fronteira
// "interface × mundo". O motor determinístico (src/core/conhecimento.ts, parte t1) pode trazer `highlight` e
// `outOfUniverse` nas respostas; esta camada lê esses campos de forma tolerante (são opcionais) e completa com um
// FAQ mínimo da própria interface — quem explica botão e tecla é a UI, nunca um morador.
import { normalizeText, tokenizeText, type GuideAnswer, type NpcAnswer, type SuggestedQuestion } from '../core/conhecimento.ts'
import type { Level, Vec } from '../core/types.ts'

export type GuideHighlightKind = 'mapa' | 'quest' | 'objeto' | 'ui'

/** Painel que o destaque de interface pode abrir junto com o pulso. */
export type GuideHighlightPanel = 'mapa' | 'atalhos' | 'missoes' | 'menu' | 'caderno' | 'diario' | 'guia'

export interface GuideHighlight {
  kind: GuideHighlightKind
  /** rótulo curto mostrado no mapa grande e no botão */
  label?: string
  /** ponto no chão (mapa/objeto) */
  at?: Vec
  place?: string
  npcId?: string
  city?: string
  /** missão (desafio) a abrir/destacar */
  challengeId?: string
  /** objeto do mundo (spot, estação…) a destacar */
  objectId?: string
  objectKind?: string
  /** seletor CSS do controle do HUD a pulsar */
  selector?: string
  panel?: GuideHighlightPanel
}

export interface GuideHighlightOpts {
  /** abrir o mapa grande junto (destaque de mapa) */
  abrirMapa?: boolean
  /** mandar o herói andar até o ponto (destaque de objeto) */
  andar?: boolean
}

const KIND_ALIASES: Record<string, GuideHighlightKind> = {
  mapa: 'mapa', map: 'mapa', lugar: 'mapa', place: 'mapa',
  quest: 'quest', missao: 'quest', 'missão': 'quest', challenge: 'quest',
  objeto: 'objeto', object: 'objeto', item: 'objeto', prop: 'objeto',
  ui: 'ui', hud: 'ui', interface: 'ui', controle: 'ui',
}

const PANELS = new Set<GuideHighlightPanel>(['mapa', 'atalhos', 'missoes', 'menu', 'caderno', 'diario', 'guia'])

const isVec = (v: unknown): v is Vec => Boolean(v) && typeof (v as Vec).x === 'number' && typeof (v as Vec).z === 'number'
  && Number.isFinite((v as Vec).x) && Number.isFinite((v as Vec).z)
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)

/** Aceita o destaque do motor em qualquer das grafias previstas (pt/en) e descarta o que não dá para usar. */
export function normalizeHighlight(raw: unknown): GuideHighlight | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const kind = KIND_ALIASES[String(r.kind ?? r.tipo ?? '').toLowerCase()]
  if (!kind) return null
  const at = isVec(r.at) ? { x: r.at.x, z: r.at.z } : isVec(r.pos) ? { x: r.pos.x, z: r.pos.z } : undefined
  const panelRaw = str(r.panel ?? r.painel) as GuideHighlightPanel | undefined
  const h: GuideHighlight = {
    kind,
    label: str(r.label ?? r.rotulo),
    at,
    place: str(r.place ?? r.lugar),
    npcId: str(r.npcId),
    city: str(r.city ?? r.cidade),
    challengeId: str(r.challengeId ?? r.questId ?? r.missao),
    objectId: str(r.objectId ?? r.objetoId),
    objectKind: str(r.objectKind ?? r.tipoObjeto),
    selector: str(r.selector ?? r.seletor),
    panel: panelRaw && PANELS.has(panelRaw) ? panelRaw : undefined,
  }
  for (const k of Object.keys(h) as (keyof GuideHighlight)[]) if (h[k] === undefined) delete h[k]
  return h
}

/** Destaque de uma resposta (campo opcional do motor). */
export const highlightOf = (ans: unknown): GuideHighlight | null =>
  ans && typeof ans === 'object' ? normalizeHighlight((ans as { highlight?: unknown }).highlight) : null

/** Texto do botão de destaque, por tipo. */
export function highlightButtonLabel(h: GuideHighlight): string {
  switch (h.kind) {
    case 'mapa': return '📍 Destacar no mapa'
    case 'quest': return '📜 Destacar missão'
    case 'objeto': return '✨ Destacar objeto'
    default: return '✨ Mostrar na tela'
  }
}

/** A pergunta feita ao morador é sobre o jogo (botão, tecla, menu), não sobre o mundo dele. */
export function isOutOfUniverse(ans: NpcAnswer | null | undefined): boolean {
  if (!ans) return false
  const flag = (ans as { outOfUniverse?: unknown }).outOfUniverse
  if (typeof flag === 'boolean') return flag
  // motor sem a fronteira ainda: pergunta não entendida que casa com o FAQ da interface
  return !ans.matched && matchInterfaceFaq(ans.query) !== null
}

// ---------------------------------------------------------------------------------------------------------------
// FAQ da interface (só o que é da UI: botões, teclas, painéis). Respostas em português, sempre com um destaque.
// ---------------------------------------------------------------------------------------------------------------

export interface InterfaceFaq {
  id: string
  pergunta: string
  resposta: string
  termos: readonly string[]
  highlight: GuideHighlight
}

export const INTERFACE_FAQ: readonly InterfaceFaq[] = [
  {
    id: 'ui:mapa', pergunta: 'Como abro o mapa da cidade?',
    resposta: 'Toque no ⤢ ao lado do minimapa (canto de baixo, à esquerda) ou aperte M. No mapa grande, tocar num ponto manda o herói andar até lá.',
    termos: ['mapa', 'minimapa', 'map', 'karte', 'carte'],
    highlight: { kind: 'ui', selector: '#mapaMini', panel: 'mapa', label: 'Mapa' },
  },
  {
    id: 'ui:missoes', pergunta: 'Onde vejo as missões?',
    resposta: 'Aperte J ou abra o caderno (Tab) e toque em “Missões”. O quadro mostra o que está aberto na cidade e o próximo passo.',
    termos: ['missao', 'missoes', 'quest', 'tarefa', 'objetivo', 'capitulo'],
    highlight: { kind: 'ui', selector: '#missaoBtn', panel: 'missoes', label: 'Missões' },
  },
  {
    id: 'ui:atalhos', pergunta: 'Quais são as teclas e atalhos?',
    resposta: 'Aperte H para a lista completa. Principais: WASD anda, Espaço conversa/pega, M mapa, J missões, G este Guia, Esc fecha.',
    termos: ['tecla', 'teclas', 'atalho', 'atalhos', 'teclado', 'controle', 'controles', 'comandos', 'botoes'],
    highlight: { kind: 'ui', selector: '#atalhosBtn', panel: 'atalhos', label: 'Atalhos' },
  },
  {
    id: 'ui:conversar', pergunta: 'Como converso com um morador?',
    resposta: 'Chegue perto dele e aperte Espaço (ou toque nele). As conversas abertas aparecem no canto de cima, à esquerda; Q leva até a mais perto.',
    termos: ['conversar', 'converso', 'falar', 'morador', 'moradores', 'npc', 'pessoa', 'chamado', 'chamados'],
    highlight: { kind: 'ui', selector: '#chamados', label: 'Conversas abertas' },
  },
  {
    id: 'ui:voz', pergunta: 'Como pergunto por voz?',
    resposta: 'Toque no 🎤 ao lado do campo. O botão ao lado alterna o idioma da escuta entre o da cidade e o português. Se o navegador não ouvir, escreva.',
    termos: ['voz', 'microfone', 'mic', 'falar', 'audio', 'ouvir'],
    highlight: { kind: 'ui', selector: '.guia-mic', label: 'Microfone' },
  },
  {
    id: 'ui:diario', pergunta: 'Onde ficam minhas pistas?',
    resposta: 'Na aba Diário deste Guia: pistas, encaminhamentos e viagens, com “Ir até lá”. O número no botão Guia é o que ainda está pendente.',
    termos: ['diario', 'pista', 'pistas', 'anotacao', 'anotacoes', 'encaminhamento'],
    highlight: { kind: 'ui', selector: '#guiaFab', panel: 'diario', label: 'Diário' },
  },
  {
    id: 'ui:caderno', pergunta: 'Onde vejo meu progresso e o caderno?',
    resposta: 'Toque no retrato do herói (canto de cima) ou aperte Tab: caderno, trilha, carimbos, idioma, herói e bolsa.',
    termos: ['caderno', 'progresso', 'carimbo', 'carimbos', 'inventario', 'bolsa', 'heroi', 'ficha', 'xp', 'nivel'],
    highlight: { kind: 'ui', selector: '#quadro', panel: 'menu', label: 'Caderno' },
  },
  {
    id: 'ui:som', pergunta: 'Como ligo ou desligo o som?',
    resposta: 'Abra o caderno (Tab) e toque no 🔊 do rodapé.',
    termos: ['som', 'mudo', 'volume', 'silencio', 'musica'],
    highlight: { kind: 'ui', selector: '#som', panel: 'menu', label: 'Som' },
  },
  {
    id: 'ui:traducao', pergunta: 'Como vejo a tradução das falas?',
    resposta: 'Na conversa, aperte T ou toque em “ver tradução”; 🔁 repete e 🐢 fala mais devagar.',
    termos: ['traducao', 'traduzir', 'portugues', 'entender', 'devagar', 'repetir'],
    highlight: { kind: 'ui', selector: '#dialogo', label: 'Conversa' },
  },
]

/** Encontra a pergunta de interface (determinístico, por termos normalizados). */
export function matchInterfaceFaq(query: string): InterfaceFaq | null {
  const tokens = new Set(tokenizeText(query))
  if (!tokens.size) return null
  const norm = normalizeText(query)
  let best: InterfaceFaq | null = null
  let bestScore = 0
  for (const f of INTERFACE_FAQ) {
    if (normalizeText(f.pergunta) === norm) return f
    let score = 0
    for (const t of f.termos) if (tokens.has(t)) score += t.length >= 5 ? 2 : 1
    if (score > bestScore) { best = f; bestScore = score }
  }
  return bestScore > 0 ? best : null
}

/** Sugestões rápidas "Ajuda / Interface" (formato das sugestões do motor). */
export function suggestedInterfaceQuestions(limit = 4): SuggestedQuestion[] {
  return INTERFACE_FAQ.slice(0, limit).map(f => ({ intentId: f.id, topic: 'costume' as const, target: f.pergunta, pt: f.pergunta }))
}

/** Resposta do Guia para uma pergunta de interface (PT, com destaque). */
export function interfaceAnswer(faq: InterfaceFaq, cityId: string, level: Level, query: string): GuideAnswer & { interface: true } {
  return {
    mode: 'guide', cityId, lang: 'pt', level, query, matched: true, intentId: faq.id,
    reply: { target: faq.resposta, pt: '' }, suggestions: [], score: 100,
    // O destaque da UI é tolerante (label opcional); o núcleo o relê por normalizeHighlight/highlightOf.
    highlight: faq.highlight as unknown as GuideAnswer['highlight'], interface: true,
  }
}

/** A resposta veio do FAQ de interface (do motor ou daqui). */
export const isInterfaceAnswer = (ans: unknown): boolean => {
  if (!ans || typeof ans !== 'object') return false
  const a = ans as { interface?: unknown; topic?: unknown; intentId?: unknown }
  return a.interface === true || a.topic === 'interface' || (typeof a.intentId === 'string' && /^(ui|interface)[:.]/.test(a.intentId))
}

// ---------------------------------------------------------------------------------------------------------------
// Onde fica o destaque (função pura sobre o mapa e os moradores; sem DOM nem three.js)
// ---------------------------------------------------------------------------------------------------------------

export interface MundoParaDestaque {
  cityId: string
  cityName?: string
  start?: Vec
  npcs: readonly { id: string; at: Vec }[]
  labels: readonly { text: string; at: Vec }[]
  boxes?: readonly { name?: string; x: number; z: number }[]
  stations?: readonly { id?: string; label: string; at: Vec }[]
  spots?: readonly { id: string; at: Vec }[]
  /** posição viva do morador, se o render souber */
  onde?: (id: string) => Vec | undefined
}

const normLugar = (v: string) => normalizeText(v.replace(/^[↓↑←→~\s]+/, ''))

/** Ponto no chão de um destaque: `at` explícito, morador, placa ou estação com o nome do lugar. */
export function resolverPontoDestaque(h: GuideHighlight, m: MundoParaDestaque): Vec | null {
  if (h.city && h.city !== m.cityId) return m.stations?.[0]?.at ?? null
  if (h.at) return h.at
  if (h.kind === 'objeto' && h.objectKind === 'station') {
    // 'station' é a estação genérica do FAQ global: a da cidade atual (toda cidade tem uma).
    const st = h.objectId === 'station' ? m.stations?.[0]
      : m.stations?.find(x => x.id === h.objectId || normLugar(x.label) === normLugar(h.objectId ?? ''))
    if (st) return st.at
  }
  if (h.kind === 'objeto' && h.objectKind === 'spot') {
    const sp = m.spots?.find(x => x.id === h.objectId)
    if (sp) return sp.at
  }
  if (h.npcId) {
    const vivo = m.onde?.(h.npcId)
    if (vivo) return vivo
    const n = m.npcs.find(x => x.id === h.npcId)
    if (n) return n.at
  }
  if (h.place) {
    const p = normLugar(h.place)
    if (p) {
      const st = m.stations?.find(x => normLugar(x.label) === p)
      if (st) return st.at
      const l = m.labels.find(x => normLugar(x.text) === p || x.text.split('·').some(part => normLugar(part) === p))
        ?? m.labels.find(x => {
          const cabeca = normLugar(x.text.split('·')[0])
          return normLugar(x.text).includes(p) || (cabeca.length >= 4 && p.includes(cabeca))
        })
      if (l) return l.at
      const box = m.boxes?.find(b => b.name && normLugar(b.name) === p)
      if (box) return { x: box.x, z: box.z }
      if (m.cityName && m.start && m.cityName.split('·').some(part => normLugar(part) === p)) return m.start
    }
  }
  return null
}

/** Rótulo do destaque no mapa grande. */
export const rotuloDestaque = (h: GuideHighlight): string | undefined => h.label ?? h.place

/** O destaque se apaga sozinho: depois de `duracaoMs` ou quando o herói chega a `raio` metros. */
export function destaqueExpirou(d: { at: Vec; ate: number }, agora: number, heroi: Vec, raio = 2.5): boolean {
  return agora >= d.ate || Math.hypot(heroi.x - d.at.x, heroi.z - d.at.z) <= raio
}
