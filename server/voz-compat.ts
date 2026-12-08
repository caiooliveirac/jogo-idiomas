// Ponte de compatibilidade entre o backend (t3), o núcleo de voz/escuta (t1) e o catálogo de vozes (t2).
// Quando `server/vozes-catalogo.ts` (t2), `precosDoModelo` (t1) e `registrarEscutaTurno` (t1) entram no
// branch de integração, são usados automaticamente sem conflito de merge; antes disso, os fallbacks abaixo
// mantêm o contrato HTTP 100% operacional e testável.
import type { ItemCurriculo } from '../src/core/curriculo.ts'
import { acharItens, registrar } from '../src/core/conversa/motor.ts'
import * as respostaCore from '../src/core/conversa/resposta.ts'
import type { Evidencia, Ficha, PedidoTurno, Percurso } from '../src/core/conversa/tipos.ts'
import * as turnoCore from '../src/core/conversa/turno.ts'
import type { Partida } from '../src/core/conversa/turno.ts'

export const MODELO_TTS_PADRAO = 'eleven_v4_turbo'

export interface CandidataVoz {
  voiceId: string
  nome?: string
  idioma?: string
  sotaque?: string
  nota?: string
}

export interface RegistroVozNpc {
  cidade: string
  npc: string
  nome?: string
  lang: string
  voiceId: string
  fraseTeste: string
  candidatas?: CandidataVoz[]
  [k: string]: unknown
}

export interface CatalogoVozes {
  readonly MODELO_TTS_CONVERSA: string
  vozDoNpc(cidade: string, npc: string): RegistroVozNpc | null
  vozesDaCidade(cidade: string): RegistroVozNpc[]
  candidataDoNpc(cidade: string, npc: string, idx?: number): CandidataVoz | null
  languageCodeParaTts(lang: string): string | undefined
}

export interface InterrupcaoTurno {
  turno: string
  falasOuvidas: number
  trechoOuvido?: string
}

export type PedidoTurnoVoz = PedidoTurno & {
  modoVoz?: boolean
  interrompeu?: InterrupcaoTurno
}

export interface PedidoEscuta {
  turno: string
  cidade: string
  npc: string
  indicesOuvidos: number[]
  cortada?: boolean
  trechoOuvido?: string
}

export interface ResultadoEscuta {
  evidencias: Evidencia[]
  repetido: boolean
}

export type TurnoGuardadoServidor = Partida['turnos'][string] & {
  cidade?: string
  npc?: string
  escutaIndices?: number[]
}

// ---------- Preços de modelos (t1: precosDoModelo) ----------

export const PRECO_OPUS_55: respostaCore.Precos = { entrada: 5, saida: 25, cacheEscrita: 6.25, cacheLeitura: 0.50 }
export const PRECO_SONNET_55: respostaCore.Precos = { entrada: 3, saida: 15, cacheEscrita: 3.75, cacheLeitura: 0.30 }

type FnPrecosDoModelo = (modelo: string) => respostaCore.Precos

/** Leitura dinâmica de export opcional (sem gerar aviso IMPORT_IS_UNDEFINED no Rolldown antes do merge de t1). */
function exportOpcional<T>(mod: object, nome: string): T | undefined {
  const desc = Object.getOwnPropertyDescriptor(mod, nome)
  return desc ? (desc.value as T) : undefined
}

export function precosDoModeloCompat(modelo: string): respostaCore.Precos {
  const fn = exportOpcional<FnPrecosDoModelo>(respostaCore, 'precosDoModelo')
  if (typeof fn === 'function') return fn(modelo)
  if (/opus/i.test(modelo)) return PRECO_OPUS_55
  if (/sonnet/i.test(modelo)) return PRECO_SONNET_55
  return respostaCore.PRECO_HAIKU_55
}

// ---------- Escuta honesta (t1: registrarEscutaTurno) ----------

type FnRegistrarEscuta = (
  p: Partida,
  escuta: PedidoEscuta,
  deps: { fichas: Record<string, Ficha>; percurso?: Percurso; itens: readonly ItemCurriculo[]; agora: number },
) => ResultadoEscuta

export function temEscutaNativaNoCore(): boolean {
  return typeof exportOpcional(turnoCore, 'registrarEscutaTurno') === 'function'
}

export function registrarEscutaTurnoCompat(
  p: Partida,
  escuta: PedidoEscuta,
  deps: { fichas: Record<string, Ficha>; percurso?: Percurso; itens: readonly ItemCurriculo[]; agora: number },
): ResultadoEscuta {
  const fn = exportOpcional<FnRegistrarEscuta>(turnoCore, 'registrarEscutaTurno')
  if (typeof fn === 'function') return fn(p, escuta, deps)

  const salvo = p.turnos[escuta.turno] as TurnoGuardadoServidor | undefined
  const f = deps.fichas[escuta.npc]
  if (!salvo || !f) return { evidencias: [], repetido: false }

  const falas = salvo.resultado.resposta.fala
  const jaRegistrados = new Set(salvo.escutaIndices ?? [])
  const validos = [...new Set(escuta.indicesOuvidos)]
    .filter(i => Number.isInteger(i) && i >= 0 && i < falas.length)
    .sort((a, b) => a - b)

  if (validos.length === 0) {
    const repetido = salvo.escutaIndices !== undefined
    salvo.escutaIndices ??= []
    return { evidencias: [], repetido }
  }

  const novos = validos.filter(i => !jaRegistrados.has(i))
  if (novos.length === 0) return { evidencias: [], repetido: true }

  const textoOuvido = novos.map(i => falas[i].orig).join(' ').trim()
  const itensAchados = acharItens(f.lang, deps.itens, textoOuvido)
  const conv = [...p.conversas].reverse().find(c => c.npc === f.id && c.cidade === f.cidade)
  const onde = `conversa:${f.id}:${salvo.resultado.resposta.assunto || 'livre'}`
  const tentativa = `${escuta.turno}:escuta`

  const evidencias: Evidencia[] = itensAchados.map((item, k) => ({
    item,
    nivel: 'visto',
    modo: 'exposicao',
    iniciativa: 'npc',
    apoios: [],
    t: deps.agora,
    onde,
    npc: f.id,
    conversa: conv?.id ?? '',
    trecho: (escuta.trechoOuvido?.trim() || textoOuvido).slice(0, 300),
    tentativa,
    id: `${tentativa}#${jaRegistrados.size}:${k}`,
    origem: 'conversa',
    canal: 'escuta',
    acao: 'ouviu',
  }))

  if (evidencias.length) {
    registrar(p.registro, evidencias)
    if (conv) {
      for (const e of evidencias) {
        if (!conv.revisar.includes(e.item) && !conv.progresso.includes(e.item)) conv.revisar.push(e.item)
      }
    }
  }
  salvo.escutaIndices = [...new Set([...jaRegistrados, ...novos])].sort((a, b) => a - b)
  return { evidencias, repetido: false }
}

// ---------- Catálogo de vozes (t2: server/vozes-catalogo.ts) ----------

interface ModuloCatalogoVozes {
  MODELO_TTS_CONVERSA?: string
  vozDoNpc?: (cidade: string, npc: string) => unknown
  vozesDaCidade?: (cidade: string) => unknown
  candidataDoNpc?: (cidade: string, npc: string, idx?: number) => unknown
  languageCodeParaTts?: (lang: string) => string | undefined
}

const modulosCatalogo = import.meta.glob('./vozes-catalogo.ts', { eager: true }) as Record<string, ModuloCatalogoVozes>
const catalogoExterno: ModuloCatalogoVozes | null = Object.values(modulosCatalogo)[0] ?? null

const FALLBACK_VOZES: Record<string, Record<string, RegistroVozNpc>> = {
  freiburg: {
    hug: {
      cidade: 'freiburg',
      npc: 'hug',
      nome: 'Frau Hug',
      lang: 'de',
      voiceId: '2u6kiLUHZQyWv9FSjahn',
      fraseTeste: 'Guten Tag! Frische Brezeln aus Freiburg, noch warm aus dem Ofen.',
      candidatas: [
        { voiceId: '2u6kiLUHZQyWv9FSjahn', nome: 'Bärbel, Seniorin mit warmer Stimme', idioma: 'de', sotaque: 'DE', nota: 'Primeira candidata (acervo roteirizado)' },
      ],
    },
    lena: {
      cidade: 'freiburg',
      npc: 'lena',
      nome: 'Lena',
      lang: 'de',
      voiceId: 'N6qqKFFNwjlxdW6BXD71',
      fraseTeste: 'Hallo! Hast du mein kleines Boot im Bächle in Freiburg gesehen?',
      candidatas: [
        { voiceId: 'N6qqKFFNwjlxdW6BXD71', nome: 'Lena (candidata atual do acervo)', idioma: 'de', sotaque: 'DE', nota: 'Continuidade com clipes roteirizados' },
      ],
    },
    yilmaz: {
      cidade: 'freiburg',
      npc: 'yilmaz',
      nome: 'Frau Yilmaz',
      lang: 'de',
      voiceId: 'otF9rqKzRHFgfwf6serQ',
      fraseTeste: 'Guten Morgen! Frische Äpfel und Birnen vom Münstermarkt!',
      candidatas: [{ voiceId: 'otF9rqKzRHFgfwf6serQ', nome: 'Frau Yilmaz (acervo)', idioma: 'de' }],
    },
    nico: {
      cidade: 'freiburg',
      npc: 'nico',
      nome: 'Nico',
      lang: 'de',
      voiceId: 'Seca2SXp7hIZ3wdrjhWc',
      fraseTeste: 'Hallo! Einen Kaffee mit oder ohne Milch?',
      candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', nome: 'Alexander Stein', idioma: 'de' }],
    },
    sommer: {
      cidade: 'freiburg',
      npc: 'sommer',
      nome: 'Frau Sommer',
      lang: 'de',
      voiceId: 'otF9rqKzRHFgfwf6serQ',
      fraseTeste: 'Guten Tag! Bitte ruhig in der Bibliothek.',
      candidatas: [{ voiceId: 'otF9rqKzRHFgfwf6serQ', nome: 'Frau Sommer (fallback)', idioma: 'de' }],
    },
    seidel: {
      cidade: 'freiburg',
      npc: 'seidel',
      nome: 'Martina Seidel',
      lang: 'de',
      voiceId: 'otF9rqKzRHFgfwf6serQ',
      fraseTeste: 'Willkommen in der Weinstube! Setzen Sie sich gern.',
      candidatas: [{ voiceId: 'otF9rqKzRHFgfwf6serQ', nome: 'Martina Seidel (fallback)', idioma: 'de' }],
    },
    lenz: {
      cidade: 'freiburg',
      npc: 'lenz',
      nome: 'Dr. Lenz',
      lang: 'de',
      voiceId: 'Seca2SXp7hIZ3wdrjhWc',
      fraseTeste: 'Guten Tag! Das Freiburger Archiv hat alte Pläne der Stadt.',
      candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', nome: 'Dr. Lenz (fallback)', idioma: 'de' }],
    },
  },
  strasbourg: {
    roux: { cidade: 'strasbourg', npc: 'roux', nome: 'Madame Roux', lang: 'fr', voiceId: '2u6kiLUHZQyWv9FSjahn', fraseTeste: 'Bonjour ! Un croissant chaud de Strasbourg ?', candidatas: [{ voiceId: '2u6kiLUHZQyWv9FSjahn', idioma: 'fr' }] },
    lucie: { cidade: 'strasbourg', npc: 'lucie', nome: 'Lucie', lang: 'fr', voiceId: 'N6qqKFFNwjlxdW6BXD71', fraseTeste: 'Salut ! Tu veux voir la cathédrale de Strasbourg ?', candidatas: [{ voiceId: 'N6qqKFFNwjlxdW6BXD71', idioma: 'fr' }] },
    bastien: { cidade: 'strasbourg', npc: 'bastien', nome: 'Bastien', lang: 'fr', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: 'Bonjour ! La rue Mercière est animée aujourd’hui.', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'fr' }] },
  },
  kyoto: {
    haruto: { cidade: 'kyoto', npc: 'haruto', nome: 'Haruto', lang: 'ja', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: 'こんにちは！京都の木工の工房へようこそ。', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'ja' }] },
    tanaka: { cidade: 'kyoto', npc: 'tanaka', nome: 'Tanaka-san', lang: 'ja', voiceId: '2u6kiLUHZQyWv9FSjahn', fraseTeste: 'いらっしゃいませ！あたたかいだんごがありますよ。', candidatas: [{ voiceId: '2u6kiLUHZQyWv9FSjahn', idioma: 'ja' }] },
    mei: { cidade: 'kyoto', npc: 'mei', nome: 'Mei', lang: 'ja', voiceId: 'N6qqKFFNwjlxdW6BXD71', fraseTeste: 'こんにちは！京都のお寺はもう見ましたか。', candidatas: [{ voiceId: 'N6qqKFFNwjlxdW6BXD71', idioma: 'ja' }] },
    fumiko: { cidade: 'kyoto', npc: 'fumiko', nome: 'Fumiko', lang: 'ja', voiceId: 'otF9rqKzRHFgfwf6serQ', fraseTeste: 'こんにちは。新鮮な魚がありますよ。', candidatas: [{ voiceId: 'otF9rqKzRHFgfwf6serQ', idioma: 'ja' }] },
    kazuo: { cidade: 'kyoto', npc: 'kazuo', nome: 'Kazuo-san', lang: 'ja', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: 'こんにちは。今日はいい天気ですね。', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'ja' }] },
    kosei: { cidade: 'kyoto', npc: 'kosei', nome: 'Kōsei', lang: 'ja', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: 'こんにちは。この通りは静かでしょう。', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'ja' }] },
  },
  xian: {
    laoma: { cidade: 'xian', npc: 'laoma', nome: 'Lǎo Mǎ', lang: 'zh', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: '你好！欢迎来西安，要一碗羊肉泡馍吗？', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'zh' }] },
    xiaoyun: { cidade: 'xian', npc: 'xiaoyun', nome: 'Xiǎo Yún', lang: 'zh', voiceId: 'N6qqKFFNwjlxdW6BXD71', fraseTeste: '早上好！欢迎来西安北院门。', candidatas: [{ voiceId: 'N6qqKFFNwjlxdW6BXD71', idioma: 'zh' }] },
    laobai: { cidade: 'xian', npc: 'laobai', nome: 'Lǎo Bái', lang: 'zh', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: '你好！来看看鼓楼这边的老店吧。', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'zh' }] },
    yangayi: { cidade: 'xian', npc: 'yangayi', nome: 'Yáng Āyí', lang: 'zh', voiceId: '2u6kiLUHZQyWv9FSjahn', fraseTeste: '你好呀！今天想买点什么？', candidatas: [{ voiceId: '2u6kiLUHZQyWv9FSjahn', idioma: 'zh' }] },
    laozhou: { cidade: 'xian', npc: 'laozhou', nome: 'Lǎo Zhōu', lang: 'zh', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: '你好，慢慢走，别着急。', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'zh' }] },
    hejie: { cidade: 'xian', npc: 'hejie', nome: 'Hé Jiě', lang: 'zh', voiceId: 'otF9rqKzRHFgfwf6serQ', fraseTeste: '欢迎光临！喝杯热茶吧。', candidatas: [{ voiceId: 'otF9rqKzRHFgfwf6serQ', idioma: 'zh' }] },
  },
  cairo: {
    sayyid: { cidade: 'cairo', npc: 'sayyid', nome: 'ʿAmm Sayyid', lang: 'arz', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: 'أهلاً يا باشا! تشرب شاي بالنعناع في شارع المعز؟', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'ar', sotaque: 'EG' }] },
    salma: { cidade: 'cairo', npc: 'salma', nome: 'Salma', lang: 'arz', voiceId: 'N6qqKFFNwjlxdW6BXD71', fraseTeste: 'أهلاً بيك في القاهرة! عايز فاكهة طازة؟', candidatas: [{ voiceId: 'N6qqKFFNwjlxdW6BXD71', idioma: 'ar', sotaque: 'EG' }] },
    nadia: { cidade: 'cairo', npc: 'nadia', nome: 'Nadia', lang: 'arz', voiceId: 'otF9rqKzRHFgfwf6serQ', fraseTeste: 'صباح الخير! إزيك النهارده؟', candidatas: [{ voiceId: 'otF9rqKzRHFgfwf6serQ', idioma: 'ar', sotaque: 'EG' }] },
    karim: { cidade: 'cairo', npc: 'karim', nome: 'Karim', lang: 'arz', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: 'أهلاً يا صاحبي! الدنيا حلوة في المعز.', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'ar', sotaque: 'EG' }] },
    hasan: { cidade: 'cairo', npc: 'hasan', nome: 'Ḥasan', lang: 'arz', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: 'السلام عليكم! محتاج مساعدة؟', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'ar', sotaque: 'EG' }] },
    tarek: { cidade: 'cairo', npc: 'tarek', nome: 'Dr. Tarek', lang: 'arz', voiceId: 'Seca2SXp7hIZ3wdrjhWc', fraseTeste: 'أهلاً وسهلاً! الصيدلية مفتوحة.', candidatas: [{ voiceId: 'Seca2SXp7hIZ3wdrjhWc', idioma: 'ar', sotaque: 'EG' }] },
  },
}

function normalizarCandidata(raw: unknown): CandidataVoz | null {
  if (!raw) return null
  if (typeof raw === 'string' && raw.trim()) return { voiceId: raw.trim() }
  if (typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const voiceId = typeof o.voiceId === 'string' ? o.voiceId.trim() : typeof o.id === 'string' ? o.id.trim() : ''
  if (!voiceId) return null
  return { ...(o as Record<string, unknown>), voiceId } as CandidataVoz
}

function normalizarRegistro(raw: unknown, cidade: string, npc: string): RegistroVozNpc | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const voiceId = typeof o.voiceId === 'string' ? o.voiceId.trim() : typeof o.id === 'string' ? o.id.trim() : ''
  if (!voiceId) return null
  const lang = typeof o.lang === 'string' ? o.lang : typeof o.idioma === 'string' ? o.idioma : ''
  const fraseTeste = typeof o.fraseTeste === 'string' ? o.fraseTeste : typeof o.amostra === 'string' ? o.amostra : ''
  const candidatas = Array.isArray(o.candidatas)
    ? o.candidatas.map(normalizarCandidata).filter((c): c is CandidataVoz => c !== null)
    : undefined
  const npcResolvido = typeof o.npc === 'string' && o.npc
    ? o.npc
    : (typeof o.voiceId === 'string' && typeof o.id === 'string' && o.id ? o.id : npc)
  return {
    ...o,
    cidade: typeof o.cidade === 'string' ? o.cidade : cidade,
    npc: npcResolvido,
    lang,
    voiceId,
    fraseTeste,
    ...(candidatas ? { candidatas } : {}),
  }
}

export function languageCodeParaTtsFallback(lang: string): string | undefined {
  const l = lang.trim().toLowerCase()
  if (!l) return undefined
  if (l === 'arz' || l === 'ar') return 'ar'
  if (/^[a-z]{2}$/.test(l)) return l
  return undefined
}

export const MODELO_TTS_CONVERSA: string = catalogoExterno?.MODELO_TTS_CONVERSA || MODELO_TTS_PADRAO

export const CATALOGO_VOZES_PADRAO: CatalogoVozes = {
  MODELO_TTS_CONVERSA,
  vozDoNpc(cidade: string, npc: string): RegistroVozNpc | null {
    const c = cidade.trim().toLowerCase()
    const n = npc.trim().toLowerCase()
    if (catalogoExterno?.vozDoNpc) {
      return normalizarRegistro(catalogoExterno.vozDoNpc(c, n), c, n)
    }
    return FALLBACK_VOZES[c]?.[n] ?? null
  },
  vozesDaCidade(cidade: string): RegistroVozNpc[] {
    const c = cidade.trim().toLowerCase()
    if (catalogoExterno?.vozesDaCidade) {
      const lista = catalogoExterno.vozesDaCidade(c)
      if (Array.isArray(lista)) {
        return lista
          .map(x => {
            const npc = typeof (x as Record<string, unknown>)?.npc === 'string' ? String((x as Record<string, unknown>).npc) : ''
            return normalizarRegistro(x, c, npc)
          })
          .filter((x): x is RegistroVozNpc => x !== null)
      }
      return []
    }
    return Object.values(FALLBACK_VOZES[c] ?? {})
  },
  candidataDoNpc(cidade: string, npc: string, idx = 0): CandidataVoz | null {
    const c = cidade.trim().toLowerCase()
    const n = npc.trim().toLowerCase()
    if (!Number.isInteger(idx) || idx < 0) return null
    if (catalogoExterno?.candidataDoNpc) {
      const res = normalizarCandidata(catalogoExterno.candidataDoNpc(c, n, idx))
      if (res) return res
      const reg = this.vozDoNpc(c, n)
      if (!reg) return null
      if (reg.candidatas && idx < reg.candidatas.length) return reg.candidatas[idx]
      return idx === 0 ? { voiceId: reg.voiceId } : null
    }
    const reg = FALLBACK_VOZES[c]?.[n]
    if (!reg) return null
    if (reg.candidatas && reg.candidatas.length > 0) return reg.candidatas[idx] ?? null
    return idx === 0 ? { voiceId: reg.voiceId } : null
  },
  languageCodeParaTts(lang: string): string | undefined {
    if (catalogoExterno?.languageCodeParaTts) return catalogoExterno.languageCodeParaTts(lang)
    return languageCodeParaTtsFallback(lang)
  },
}
