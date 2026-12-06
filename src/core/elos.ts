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
import { vocabKey } from './vocab.ts'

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

/** Intervalos crescentes (em dias reais) exigidos antes de a mesma cena, frase ou alvo voltar a somar ao elo. */
export const ELO_INTERVALOS = [1, 3, 7, 14] as const
/** Alias compatível de `ELO_INTERVALOS`. */
export const INTERVALOS_ELO = ELO_INTERVALOS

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

/** Diferença assinada em dias reais entre chaves `AAAA-MM-DD` via Date.UTC (imune a DST; negativa se o relógio voltar; null se inválida). */
export function diasEntre(de: string, ate: string): number | null {
  const a = parseDiaUtc(de)
  const b = parseDiaUtc(ate)
  if (a === null || b === null) return null
  return Math.round((b - a) / DIA_MS)
}

/** Intervalo em dias reais exigido após `vezes` demonstrações pontuadas da mesma chave. */
export function intervaloEloDias(vezes: number): number {
  if (!(vezes >= 1) || !Number.isFinite(vezes)) return 0
  return ELO_INTERVALOS[Math.min(Math.floor(vezes) - 1, ELO_INTERVALOS.length - 1)]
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

/** Chave canônica de palavra-alvo: aceita `nusszopf`, `der Nusszopf` ou `de:nusszopf` → `de:nusszopf`. */
export function chavePalavra(lang: string, palavra: string): string {
  const l = lang.trim().toLowerCase()
  const t = palavra.trim()
  const semIdioma = t.toLowerCase().startsWith(`${l}:`) ? t.slice(l.length + 1) : t
  const k = vocabKey(l, semIdioma)
  return k === `${l}:` ? '' : k
}

export function pontosDemonstrados(profile: ProfileByLang | undefined, lang: string): number {
  const p = profile?.[lang.trim().toLowerCase()]
  if (!p) return 0
  return round2(Object.values(p).reduce((soma, sk) => soma + (sk?.demonstrado ?? 0), 0))
}

/** Última vez que uma cena, frase ou alvo contou para o elo (`dia` AAAA-MM-DD) e quantas vezes já contou. */
export interface EloCena {
  dia: string
  vezes: number
}
export type EloFraseRegistro = EloCena

/**
 * Pontos e memória anti-repetição do elo guardados no herói (atravessa cidades). Sem registro, usa a soma do perfil.
 * - `dia` + `pares`: teto diário por par (`<lang>:<alvo>:<skill>`) em `dia` real.
 * - `historico`: intervalo crescente por cena (`<lang>:<cena>`).
 * - `palavras`: palavras-alvo já demonstradas no idioma (`<lang>:<termo>`, chaves de `vocabKey`).
 * - `frases`: intervalo crescente por frase exata normalizada (`frase:<lang>:...`) ou alvo sem frase (`alvo:<lang>:<alvo>:<skill>`).
 * - `cenas`: campo legado do PR #197, lido apenas para migração para `historico`.
 */
export interface EloHero {
  pontos: Record<string, number>
  dia?: string
  pares?: string[]
  historico?: Record<string, EloCena>
  palavras?: string[]
  frases?: Record<string, EloFraseRegistro>
  cenas?: string[]
}

export interface SomarAoEloInput {
  lang: string
  alvo: string
  skill: Skill
  /** Cena/nó associado para o controle de intervalo por cena (`historico`), quando aplicável. */
  cena?: string
  /** Frase produzida pelo jogador (`fala`/`escrita`), usada na chave normalizada entre cenas. */
  frase?: string
  /** Palavras-alvo do léxico presentes na produção, usadas na exceção de novidade de cena. */
  palavras?: readonly string[]
  delta: number
  diaReal: string
  base: number
}

function normalizeRegistroMap(raw: unknown): Record<string, EloCena> {
  const out: Record<string, EloCena> = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const chave = k.normalize('NFC').trim().toLowerCase()
    if (!chave || FORBIDDEN_KEYS.has(chave) || !v || typeof v !== 'object' || Array.isArray(v)) continue
    const entry = v as Record<string, unknown>
    const d = typeof entry.dia === 'string' ? entry.dia.trim() : ''
    const vezes = Math.floor(Number(entry.vezes))
    if (parseDiaUtc(d) === null || !Number.isFinite(vezes) || vezes < 1) continue
    out[chave] = { dia: d, vezes }
  }
  return out
}

/** Save do PR #197 (`dia` + `cenas`): cada cena vira histórico com uma vez, preservando o bloqueio do dia. */
function migrarDiaECenas(elo: EloHero) {
  const hasCenas = Array.isArray(elo.cenas)
  if (!hasCenas && !(elo.dia !== undefined && !elo.pares?.length)) return
  if (hasCenas && typeof elo.dia === 'string' && parseDiaUtc(elo.dia.trim()) !== null) {
    const dia = elo.dia.trim()
    const historico = (elo.historico ??= {})
    for (const raw of elo.cenas ?? []) {
      if (typeof raw !== 'string') continue
      const c = raw.normalize('NFC').trim().toLowerCase()
      if (!c || FORBIDDEN_KEYS.has(c)) continue
      const r = historico[c]
      if (!r) historico[c] = { dia, vezes: 1 }
      else {
        const d = diasEntre(r.dia, dia)
        if (d !== null && d > 0) r.dia = dia
      }
    }
    if (!Object.keys(historico).length) delete elo.historico
  }
  delete elo.cenas
  if (!elo.pares?.length) delete elo.dia
}

/** Sanitiza `EloHero` de forma pura e estritamente idempotente (compatível com saves pré-#197, PR #197 e novos). */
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

  const historico = normalizeRegistroMap(obj.historico)
  const frases = normalizeRegistroMap(obj.frases)

  const palavras = Array.isArray(obj.palavras)
    ? [...new Set(obj.palavras
      .filter((p): p is string => typeof p === 'string' && p.includes(':'))
      .map(p => p.normalize('NFC').trim().toLowerCase())
      .filter(p => {
        const idx = p.indexOf(':')
        return idx > 0 && idx < p.length - 1
      }))]
    : []

  const cenas = dia && Array.isArray(obj.cenas)
    ? [...new Set(obj.cenas
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .map(x => x.normalize('NFC').trim().toLowerCase()))]
    : []

  const elo: EloHero = {
    pontos,
    ...(dia ? { dia } : {}),
    ...(pares.length ? { pares } : {}),
    ...(Object.keys(historico).length ? { historico } : {}),
    ...(palavras.length ? { palavras } : {}),
    ...(Object.keys(frases).length ? { frases } : {}),
    ...(cenas.length ? { cenas } : {}),
  }
  migrarDiaECenas(elo)

  const hasData = Object.keys(elo.pontos).length > 0
    || Boolean(elo.pares?.length)
    || Boolean(elo.historico && Object.keys(elo.historico).length > 0)
    || Boolean(elo.palavras?.length)
    || Boolean(elo.frases && Object.keys(elo.frases).length > 0)
  return hasData ? elo : undefined
}

export function pontosDoElo(state: { profile?: ProfileByLang; hero?: { elo?: EloHero } }, lang: string): number {
  const l = lang.trim().toLowerCase()
  const pontos = state.hero?.elo?.pontos
  const p = pontos && Object.hasOwn(pontos, l) ? pontos[l] : undefined
  return typeof p === 'number' && Number.isFinite(p) && p >= 0 ? p : pontosDemonstrados(state.profile, l)
}

/**
 * Soma ao elo uma demonstração sem ajuda somente quando traz evidência nova (calendário real):
 * 1. Teto diário por par (`<lang>:<alvo>:<skill>` ou `<lang>:<cena>`): máx. 1 por dia real; bloqueio não consome o par.
 * 2. Intervalo crescente por frase normalizada (`frase:<lang>:...`) ou alvo sem frase (`alvo:<lang>:<alvo>:<skill>`):
 *    só volta a contar após `1, 3, 7, 14` dias reais (`ELO_INTERVALOS`), impedindo farmar a mesma frase entre NPCs.
 * 3. Intervalo crescente por cena (`historico` em `<lang>:<cena>`): só volta a contar após `1, 3, 7, 14` dias reais,
 *    com exceção para uma palavra-alvo ainda não demonstrada no idioma (`palavras`), sem reiniciar o intervalo da cena.
 * `base` inicializa saves antigos sem rebaixar ninguém. Aceita entrada estruturada (`SomarAoEloInput`) ou posicional.
 */
export function somarAoElo(hero: { elo?: EloHero }, input: SomarAoEloInput): boolean
export function somarAoElo(
  hero: { elo?: EloHero },
  lang: string,
  cena: string,
  delta: number,
  diaReal: string,
  base: number,
  palavras?: readonly string[],
): boolean
export function somarAoElo(
  hero: { elo?: EloHero },
  inputOrLang: SomarAoEloInput | string,
  cenaArg?: string,
  deltaArg?: number,
  diaRealArg?: string,
  baseArg?: number,
  palavrasArg?: readonly string[],
): boolean {
  const isPositional = typeof inputOrLang === 'string'
  const lang = (isPositional ? inputOrLang : inputOrLang.lang).trim().toLowerCase()
  const delta = isPositional ? (deltaArg ?? 0) : inputOrLang.delta
  const diaReal = (isPositional ? (diaRealArg ?? '') : inputOrLang.diaReal).trim()
  const base = isPositional ? (baseArg ?? 0) : inputOrLang.base
  const alvo = isPositional ? '' : inputOrLang.alvo.normalize('NFC').trim().toLowerCase()
  const skill = isPositional ? undefined : inputOrLang.skill
  const cena = (isPositional ? (cenaArg ?? '') : (inputOrLang.cena ?? '')).normalize('NFC').trim().toLowerCase()
  const fraseNorm = !isPositional && inputOrLang.frase ? normalizarFraseElo(inputOrLang.frase) : ''
  const rawPalavras = isPositional ? palavrasArg : inputOrLang.palavras

  if (!(delta > 0) || !Number.isFinite(delta)) return false
  if (!lang || FORBIDDEN_KEYS.has(lang) || parseDiaUtc(diaReal) === null) return false
  if (isPositional ? !cena : !alvo) return false

  if (hero.elo) migrarDiaECenas(hero.elo)
  const existente = hero.elo

  // Regra 1: teto diário por par (não reseta `pares` nem regride `dia` se o relógio andar para trás).
  const chavePar = isPositional
    ? `${lang}:${cena}`
    : (skill && alvo ? `${lang}:${alvo}:${skill}` : undefined)
  const diaAnterior = existente?.dia && parseDiaUtc(existente.dia.trim()) !== null ? existente.dia.trim() : undefined
  const diffDia = diaAnterior ? diasEntre(diaAnterior, diaReal) : null
  if (chavePar && diffDia !== null && diffDia <= 0) {
    if (existente?.pares?.includes(chavePar)) return false
  }

  // Regra 2: intervalo crescente por frase exata normalizada ou alvo sem frase (diff < 0 nunca pontua).
  const chaveRep = skill && alvo
    ? (fraseNorm ? `frase:${lang}:${fraseNorm}` : `alvo:${lang}:${alvo}:${skill}`)
    : undefined
  if (chaveRep) {
    const regRep = existente?.frases?.[chaveRep]
    if (regRep) {
      const diff = diasEntre(regRep.dia, diaReal)
      if (diff === null || diff < intervaloEloDias(regRep.vezes)) return false
    }
  }

  // Regra 3: intervalo crescente por cena (`historico`), com exceção de palavra-alvo nova no idioma (`palavras`).
  const conhecidas = new Set(existente?.palavras ?? [])
  const novasPalavras = [...new Set((rawPalavras ?? []).map(p => chavePalavra(lang, p)).filter(Boolean))]
    .filter(k => !conhecidas.has(k))

  const chaveCena = cena && !FORBIDDEN_KEYS.has(cena) ? `${lang}:${cena}` : undefined
  let cenaModo: 'nenhuma' | 'primeira' | 'intervalo' | 'palavra-nova' = 'nenhuma'
  if (chaveCena) {
    const regCena = existente?.historico?.[chaveCena]
    if (!regCena) {
      cenaModo = 'primeira'
    } else {
      const decorridos = diasEntre(regCena.dia, diaReal)
      if (decorridos === null || decorridos <= 0) return false
      if (decorridos >= intervaloEloDias(regCena.vezes)) {
        cenaModo = 'intervalo'
      } else if (novasPalavras.length > 0) {
        cenaModo = 'palavra-nova'
      } else {
        return false
      }
    }
  }

  const elo = (hero.elo ??= { pontos: {} })
  const diaEfetivo = diffDia !== null && diffDia < 0 && diaAnterior ? diaAnterior : diaReal

  if (chavePar) {
    if (!diaAnterior || (diffDia !== null && diffDia > 0)) {
      elo.dia = diaReal
      elo.pares = [chavePar]
    } else {
      elo.dia = diaAnterior
      ;(elo.pares ??= []).push(chavePar)
    }
  }

  if (chaveRep) {
    const prevVezes = elo.frases?.[chaveRep]?.vezes ?? 0
    ;(elo.frases ??= {})[chaveRep] = { dia: diaEfetivo, vezes: prevVezes + 1 }
  }

  if (chaveCena) {
    const historico = (elo.historico ??= {})
    if (cenaModo === 'primeira') {
      historico[chaveCena] = { dia: diaEfetivo, vezes: 1 }
    } else if (cenaModo === 'intervalo') {
      const regCena = historico[chaveCena]!
      regCena.dia = diaEfetivo
      regCena.vezes += 1
    }
  }

  if (novasPalavras.length) {
    elo.palavras = [...(elo.palavras ?? []), ...novasPalavras]
  }

  const baseSeguro = Number.isFinite(base) && base > 0 ? base : 0
  const atual = Object.hasOwn(elo.pontos, lang) && typeof elo.pontos[lang] === 'number' && Number.isFinite(elo.pontos[lang]) && elo.pontos[lang] >= 0
    ? elo.pontos[lang]
    : baseSeguro
  elo.pontos[lang] = round2(atual + delta)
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
