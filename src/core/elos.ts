// Elos e medalhas (sem DOM), conforme vault `specs/elos-e-conquistas.md` (decisão do Caio, 06/12, T-17).
// Elo por idioma, de Ferro a Desafiante, sobe só com evidência demonstrada sem ajuda (P-26); nunca cai,
// nunca tranca conteúdo e é "estimativa do jogo, não certificado" (T-15). Medalhas chegam de surpresa.
// Promoção é cena: a evidência leva o elo "alcançado"; o morador da prova (CityContent.provaElo) confirma um
// tier por vez com uma pergunta da cidade. Errar reformula (T-09) e nunca rebaixa. O troféu confirmado fica na
// coleção do herói (`elo-<lang>-<tier>`), que atravessa cidades.
// Para o conteúdo, viram flags virtuais (nada é gravado como flag):
//   `elo:<lang>:<tier>` vale quando o elo CONFIRMADO chegou a esse tier ou acima (ex.: `elo:de:prata`);
//   `elo:<lang>:pronto` vale quando a evidência já passou do confirmado (há prova esperando);
//   `medalha:<id>` vale quando o herói já tem a medalha.
import type { Hero } from './rpg.ts'
import type { ProfileByLang, Skill } from './pedagogia.ts'
import type { FlagCond } from './types.ts'

export const ELOS = ['ferro', 'bronze', 'prata', 'ouro', 'platina', 'diamante', 'mestre', 'grao-mestre', 'desafiante'] as const
export type Elo = (typeof ELOS)[number]
export const ELO_NOME: Record<Elo, string> = {
  ferro: 'Ferro', bronze: 'Bronze', prata: 'Prata', ouro: 'Ouro', platina: 'Platina',
  diamante: 'Diamante', mestre: 'Mestre', 'grao-mestre': 'Grão-Mestre', desafiante: 'Desafiante',
}
/** Pontos de evidência demonstrada (soma das 6 habilidades) para chegar a cada elo. Marcos fixos, sem ranking. */
export const ELO_PISO: Record<Elo, number> = {
  ferro: 0, bronze: 3, prata: 8, ouro: 15, platina: 25, diamante: 40, mestre: 60, 'grao-mestre': 90, desafiante: 130,
}

/** Intervalos crescentes (em dias reais) exigidos antes que a mesma frase ou palavra-alvo volte a somar ao elo. */
export const INTERVALOS_ELO = [1, 3, 7, 14, 30] as const

const DIA_RX = /^(\d{4})-(\d{2})-(\d{2})$/
const DIA_MS = 86_400_000
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const round2 = (n: number) => Math.round(n * 100) / 100

function parseDiaUtc(dia: string): number | null {
  const m = DIA_RX.exec(dia)
  if (!m) return null
  const ano = Number(m[1]), mes = Number(m[2]), d = Number(m[3])
  const utc = Date.UTC(ano, mes - 1, d)
  const check = new Date(utc)
  if (check.getUTCFullYear() !== ano || check.getUTCMonth() !== mes - 1 || check.getUTCDate() !== d) return null
  return utc
}

/** Diferença assinada em dias reais entre chaves `AAAA-MM-DD` via Date.UTC (imune a DST; negativa se o relógio voltar). */
export function diasEntre(de: string, ate: string): number | null {
  const a = parseDiaUtc(de)
  const b = parseDiaUtc(ate)
  if (a === null || b === null) return null
  return Math.round((b - a) / DIA_MS)
}

/** Intervalo em dias reais exigido após `vezes` demonstrações pontuadas da mesma chave. */
export function intervaloEloDias(vezes: number): number {
  if (!(vezes >= 1) || !Number.isFinite(vezes)) return 0
  return INTERVALOS_ELO[Math.min(Math.floor(vezes) - 1, INTERVALOS_ELO.length - 1)]
}

/** Normaliza frase para a chave anti-repetição do elo (NFC, minúsculas, apóstrofo unificado, sem pontuação/espaços extras, preservando tremas/ß). */
export function normalizarFraseElo(texto: string): string {
  return texto
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .trim()
}

export function pontosDemonstrados(profile: ProfileByLang | undefined, lang: string): number {
  const p = profile?.[lang.trim().toLowerCase()]
  if (!p) return 0
  return round2(Object.values(p).reduce((soma, sk) => soma + (sk?.demonstrado ?? 0), 0))
}

export interface EloFraseRegistro {
  /** Último dia real (`AAAA-MM-DD`) em que esta chave somou ao elo. */
  dia: string
  /** Quantas vezes esta chave já somou ao elo (determina o próximo intervalo em `INTERVALOS_ELO`). */
  vezes: number
}

/** Pontos e memória anti-repetição do elo guardados no herói (atravessa cidades). Sem registro, usa a soma do perfil. */
export interface EloHero {
  pontos: Record<string, number>
  /** Último dia real (`AAAA-MM-DD`) em que houve demonstração pontuada. */
  dia?: string
  /** Pares `${lang}:${alvo}:${skill}` já pontuados em `dia` (teto diário por par). */
  pares?: string[]
  /** Histórico de intervalo crescente por chave de frase (`frase:...`) ou alvo (`alvo:...`). */
  frases?: Record<string, EloFraseRegistro>
  /** Campo legado do PR #197, preservado só para leitura/migração de saves antigos. */
  cenas?: string[]
}

export interface SomarAoEloInput {
  lang: string
  alvo: string
  skill: Skill
  frase?: string
  delta: number
  diaReal: string
  base: number
}

/** Sanitiza `EloHero` de forma pura e estritamente idempotente (compatível com saves pré-#197 e PR #197). */
export function normalizeEloHero(raw: unknown): EloHero | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const obj = raw as Record<string, unknown>

  const pontos: Record<string, number> = {}
  if (obj.pontos && typeof obj.pontos === 'object' && !Array.isArray(obj.pontos)) {
    for (const [k, v] of Object.entries(obj.pontos as Record<string, unknown>)) {
      const lang = k.trim().toLowerCase()
      const n = Number(v)
      if (!lang || FORBIDDEN_KEYS.has(lang) || !Number.isFinite(n) || n < 0) continue
      pontos[lang] = round2(n)
    }
  }

  const dia = typeof obj.dia === 'string' && parseDiaUtc(obj.dia.trim()) !== null ? obj.dia.trim() : undefined

  const pares = dia && Array.isArray(obj.pares)
    ? [...new Set(obj.pares
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .map(x => x.normalize('NFC').trim().toLowerCase()))]
    : []

  const frases: Record<string, EloFraseRegistro> = {}
  if (obj.frases && typeof obj.frases === 'object' && !Array.isArray(obj.frases)) {
    for (const [k, v] of Object.entries(obj.frases as Record<string, unknown>)) {
      const chave = k.normalize('NFC').trim().toLowerCase()
      if (!chave || FORBIDDEN_KEYS.has(chave) || !v || typeof v !== 'object' || Array.isArray(v)) continue
      const entry = v as Record<string, unknown>
      const d = typeof entry.dia === 'string' ? entry.dia.trim() : ''
      const vezes = Math.floor(Number(entry.vezes))
      if (parseDiaUtc(d) === null || !Number.isFinite(vezes) || vezes < 1) continue
      frases[chave] = { dia: d, vezes }
    }
  }

  const cenas = dia && Array.isArray(obj.cenas)
    ? [...new Set(obj.cenas
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .map(x => x.normalize('NFC').trim().toLowerCase()))]
    : []

  const hasPontos = Object.keys(pontos).length > 0
  const hasFrases = Object.keys(frases).length > 0
  if (!hasPontos && !dia && !hasFrases) return undefined

  return {
    pontos,
    ...(dia ? { dia } : {}),
    ...(pares.length ? { pares } : {}),
    ...(hasFrases ? { frases } : {}),
    ...(cenas.length ? { cenas } : {}),
  }
}

export function pontosDoElo(state: { profile?: ProfileByLang; hero?: { elo?: EloHero } }, lang: string): number {
  const l = lang.trim().toLowerCase()
  const pontos = state.hero?.elo?.pontos
  const p = pontos && Object.hasOwn(pontos, l) ? pontos[l] : undefined
  return typeof p === 'number' && Number.isFinite(p) && p >= 0 ? p : pontosDemonstrados(state.profile, l)
}

function bloqueadoPorCenaLegada(cenas: readonly string[] | undefined, lang: string, alvo: string): boolean {
  if (!cenas?.length || alvo.startsWith('vocab:')) return false
  const prefix = `${lang}:`
  for (const c of cenas) {
    const norm = c.normalize('NFC').trim().toLowerCase()
    if (!norm.startsWith(prefix)) continue
    const cena = norm.slice(prefix.length)
    if (cena && (alvo === cena || alvo.endsWith(`:${cena}`))) return true
  }
  return false
}

/**
 * Soma ao elo uma demonstração sem ajuda se ela trouxer evidência nova:
 * - Regra 1 (teto diário): no máximo 1 demonstração por `${lang}:${alvo}:${skill}` em `diaReal` (só consome o par se pontuar).
 * - Regra 2 (intervalo crescente): a mesma frase exata (`frase:${lang}:...`) ou o mesmo alvo sem frase (`alvo:${lang}:${alvo}:${skill}`)
 *   só volta a contar após `INTERVALOS_ELO` (1, 3, 7, 14, 30 dias reais). `base` inicializa saves antigos sem rebaixar ninguém.
 */
export function somarAoElo(hero: { elo?: EloHero }, input: SomarAoEloInput): boolean {
  if (!(input.delta > 0) || !Number.isFinite(input.delta)) return false
  const lang = input.lang.trim().toLowerCase()
  const alvo = input.alvo.normalize('NFC').trim().toLowerCase()
  const diaReal = input.diaReal.trim()
  if (!lang || !alvo || FORBIDDEN_KEYS.has(lang) || parseDiaUtc(diaReal) === null) return false

  const chavePar = `${lang}:${alvo}:${input.skill}`
  const fraseNorm = input.frase ? normalizarFraseElo(input.frase) : ''
  const chaveRep = fraseNorm ? `frase:${lang}:${fraseNorm}` : `alvo:${lang}:${alvo}:${input.skill}`

  const existente = hero.elo
  const diaAnterior = existente?.dia && parseDiaUtc(existente.dia.trim()) !== null ? existente.dia.trim() : undefined
  const diffDia = diaAnterior ? diasEntre(diaAnterior, diaReal) : null

  // Regra 1: teto diário por par (também respeita `cenas` legado do PR #197 no mesmo dia e não reseta se o relógio voltar).
  if (diffDia !== null && diffDia <= 0) {
    if (existente?.pares?.includes(chavePar) || bloqueadoPorCenaLegada(existente?.cenas, lang, alvo)) {
      return false
    }
  }

  // Regra 2: intervalo crescente em dias reais (diff < 0 nunca pontua).
  const reg = existente?.frases?.[chaveRep]
  if (reg) {
    const diff = diasEntre(reg.dia, diaReal)
    if (diff === null || diff < intervaloEloDias(reg.vezes)) return false
  }

  const elo = (hero.elo ??= { pontos: {} })
  const diaEfetivo = diffDia !== null && diffDia < 0 && diaAnterior ? diaAnterior : diaReal
  if (!diaAnterior || (diffDia !== null && diffDia > 0)) {
    elo.dia = diaReal
    elo.pares = [chavePar]
    delete elo.cenas
  } else {
    elo.dia = diaAnterior
    ;(elo.pares ??= []).push(chavePar)
  }

  const prevVezes = elo.frases?.[chaveRep]?.vezes ?? 0
  ;(elo.frases ??= {})[chaveRep] = { dia: diaEfetivo, vezes: prevVezes + 1 }

  const baseSeguro = Number.isFinite(input.base) && input.base > 0 ? input.base : 0
  const atual = Object.hasOwn(elo.pontos, lang) && typeof elo.pontos[lang] === 'number' && Number.isFinite(elo.pontos[lang]) && elo.pontos[lang] >= 0
    ? elo.pontos[lang]
    : baseSeguro
  elo.pontos[lang] = round2(atual + input.delta)
  return true
}

export function eloDe(pontos: number): Elo {
  let atual: Elo = 'ferro'
  for (const e of ELOS) if (pontos >= ELO_PISO[e]) atual = e
  return atual
}

/** Quanto falta para o próximo elo (null no Desafiante). */
export function proximoElo(pontos: number): { elo: Elo; faltam: number } | null {
  const i = ELOS.indexOf(eloDe(pontos))
  const prox = ELOS[i + 1]
  return prox ? { elo: prox, faltam: Math.max(0, Math.ceil((ELO_PISO[prox] - pontos) * 10) / 10) } : null
}

/** Medalha: dada de surpresa quando a condição passa a valer; nunca anunciada antes. */
export interface Medalha { id: string; nome: string; pt: string; quando: FlagCond; elogio?: { who: string; de: string; pt: string } }

const ELO_RX = /^elo:([a-z]{2,3}):([a-z-]+)$/
type EstadoVirtual = { profile?: ProfileByLang; hero?: Pick<Hero, 'collection' | 'elo'> }

/** Troféu de um tier confirmado, guardado na coleção do herói. */
export const trofeu = (lang: string, elo: Elo) => `elo-${lang}-${elo}`
/** Elo confirmado pela prova (Ferro sem prova). */
export function eloConfirmado(collection: readonly string[] | undefined, lang: string): Elo {
  let atual: Elo = 'ferro'
  for (const e of ELOS) if (e !== 'ferro' && collection?.includes(trofeu(lang, e))) atual = e
  return atual
}
/** Próximo tier a confirmar, se a evidência já chegou lá. */
export function provaPendente(state: EstadoVirtual, lang: string): Elo | null {
  const conf = ELOS.indexOf(eloConfirmado(state.hero?.collection, lang))
  const alc = ELOS.indexOf(eloDe(pontosDoElo(state, lang)))
  return alc > conf ? ELOS[conf + 1] : null
}

/** Flag virtual de elo ou medalha; `undefined` quando a flag não é desse tipo. */
export function flagDeElo(state: EstadoVirtual, f: string): boolean | undefined {
  const m = ELO_RX.exec(f)
  if (m) {
    if (m[2] === 'pronto') return provaPendente(state, m[1]) !== null
    const alvo = ELOS.indexOf(m[2] as Elo)
    if (alvo < 0) return false
    return ELOS.indexOf(eloConfirmado(state.hero?.collection, m[1])) >= alvo
  }
  if (f.startsWith('medalha:')) return Boolean(state.hero?.collection.includes(`medalha-${f.slice(8)}`))
  return undefined
}
export const ehFlagDeElo = (f: string) => ELO_RX.test(f) || f.startsWith('medalha:')
