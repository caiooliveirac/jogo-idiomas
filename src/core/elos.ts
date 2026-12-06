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
import type { ProfileByLang } from './pedagogia.ts'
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

export function pontosDemonstrados(profile: ProfileByLang | undefined, lang: string): number {
  const p = profile?.[lang.trim().toLowerCase()]
  if (!p) return 0
  return Object.values(p).reduce((soma, sk) => soma + (sk?.demonstrado ?? 0), 0)
}

/** Intervalo crescente (dias reais) para a MESMA cena voltar a contar no elo, como na revisão espaçada. */
export const ELO_INTERVALOS = [1, 3, 7, 14] as const

/** Última vez que uma cena contou para o elo (`dia` AAAA-MM-DD) e quantas vezes já contou. */
export interface EloCena { dia: string; vezes: number }
/**
 * Pontos que valem para o elo, guardados no herói (atravessa cidades). Sem registro, usa a soma do perfil.
 * `historico` (`<lang>:<cena>` → última vez que contou) e `palavras` (`<lang>:<termo>`, chaves de `vocabKey`)
 * são a memória anti-repetição. `dia`/`cenas` vêm dos saves do PR #197 e só são lidos para migrar.
 */
export interface EloHero {
  pontos: Record<string, number>
  historico?: Record<string, EloCena>
  palavras?: string[]
  dia?: string
  cenas?: string[]
}
export function pontosDoElo(state: { profile?: ProfileByLang; hero?: { elo?: EloHero } }, lang: string): number {
  const p = state.hero?.elo?.pontos?.[lang.trim().toLowerCase()]
  return typeof p === 'number' ? p : pontosDemonstrados(state.profile, lang)
}

const DIA_RX = /^(\d{4})-(\d{2})-(\d{2})$/
/** Dias de calendário entre dois `AAAA-MM-DD` (meia-noite UTC: imune a horário de verão). NaN se inválido. */
export function diasEntre(de: string, ate: string): number {
  const a = DIA_RX.exec(de), b = DIA_RX.exec(ate)
  if (!a || !b) return NaN
  const ms = (m: RegExpExecArray) => Date.UTC(+m[1], +m[2] - 1, +m[3])
  return Math.round((ms(b) - ms(a)) / 86_400_000)
}

/** Chave canônica de palavra-alvo: aceita `nusszopf`, `der Nusszopf` ou `de:nusszopf` → `de:nusszopf`. */
export function chavePalavra(lang: string, palavra: string): string {
  const l = lang.trim().toLowerCase()
  const t = palavra.trim()
  const semIdioma = t.toLowerCase().startsWith(`${l}:`) ? t.slice(l.length + 1) : t
  const k = vocabKey(l, semIdioma)
  return k === `${l}:` ? '' : k
}

/**
 * Soma ao elo a evidência nova de uma cena (pedido da frente de evidência: o elo não é contador de presença).
 * - Mesma cena no mesmo dia real nunca conta de novo (PR #197).
 * - A mesma cena volta a contar só depois de um intervalo crescente: 1, 3, 7 e, daí em diante, 14 dias reais
 *   desde a última vez que contou (`ELO_INTERVALOS`).
 * - Exceção: dentro do intervalo, conta se a evidência traz uma palavra-alvo ainda não demonstrada nesse
 *   idioma (`palavras`); isso não zera o intervalo da cena, então repetir a mesma palavra no dia seguinte não conta.
 * `base` é a soma do perfil antes da escolha, para quem ainda não tinha registro começar de onde estava.
 * O perfil de habilidades (`state.profile`) continua registrando tudo; aqui só decide o elo. Nunca tira pontos.
 */
export function somarAoElo(hero: { elo?: EloHero }, lang: string, cena: string, delta: number, diaReal: string, base: number, palavras?: readonly string[]): boolean {
  if (!(delta > 0)) return false
  const l = lang.trim().toLowerCase()
  const elo = (hero.elo ??= { pontos: {} })
  migrarDiaECenas(elo)
  const historico = (elo.historico ??= {})
  const conhecidas = new Set(elo.palavras ?? [])
  const alvo = [...new Set((palavras ?? []).map(p => chavePalavra(l, p)).filter(Boolean))]
  const novas = alvo.filter(k => !conhecidas.has(k))
  const chave = `${l}:${cena}`
  const reg = historico[chave]
  if (!reg) {
    historico[chave] = { dia: diaReal, vezes: 1 }
  } else {
    const decorridos = diasEntre(reg.dia, diaReal)
    const espera = ELO_INTERVALOS[Math.min(Math.max(reg.vezes, 1) - 1, ELO_INTERVALOS.length - 1)]
    if (decorridos > 0 && decorridos >= espera) {
      reg.dia = diaReal
      reg.vezes++
    } else if (!novas.length) return false
  }
  if (novas.length) elo.palavras = [...(elo.palavras ?? []), ...novas]
  elo.pontos[l] = (typeof elo.pontos[l] === 'number' ? elo.pontos[l] : base) + delta
  return true
}

/** Save do PR #197 (`dia` + `cenas` do dia): cada cena vira histórico com uma vez, sem reabrir o bloqueio do dia. */
function migrarDiaECenas(elo: EloHero) {
  if (elo.dia === undefined && elo.cenas === undefined) return
  const historico = (elo.historico ??= {})
  if (typeof elo.dia === 'string' && DIA_RX.test(elo.dia)) {
    for (const c of elo.cenas ?? []) {
      if (typeof c !== 'string' || !c) continue
      const r = historico[c]
      if (!r) historico[c] = { dia: elo.dia, vezes: 1 }
      else if (diasEntre(r.dia, elo.dia) > 0) r.dia = elo.dia
    }
  }
  delete elo.dia
  delete elo.cenas
}

/** Lê `hero.elo` de qualquer save (antigo, PR #197 ou novo): clona, descarta lixo e migra `dia`/`cenas`. */
export function normalizeEloHero(raw: unknown): EloHero | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const pontos: Record<string, number> = {}
  if (r.pontos && typeof r.pontos === 'object') {
    for (const [k, v] of Object.entries(r.pontos as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) pontos[k.trim().toLowerCase()] = v
    }
  }
  const elo: EloHero = { pontos }
  if (r.historico && typeof r.historico === 'object') {
    const historico: Record<string, EloCena> = {}
    for (const [k, v] of Object.entries(r.historico as Record<string, unknown>)) {
      const c = v as Partial<EloCena> | null
      if (!c || typeof c !== 'object' || typeof c.dia !== 'string' || !DIA_RX.test(c.dia)) continue
      const vezes = typeof c.vezes === 'number' && Number.isFinite(c.vezes) ? Math.max(1, Math.floor(c.vezes)) : 1
      historico[k] = { dia: c.dia, vezes }
    }
    elo.historico = historico
  }
  if (Array.isArray(r.palavras)) elo.palavras = [...new Set(r.palavras.filter((p): p is string => typeof p === 'string' && p.includes(':')))]
  if (typeof r.dia === 'string') elo.dia = r.dia
  if (Array.isArray(r.cenas)) elo.cenas = r.cenas.filter((c): c is string => typeof c === 'string')
  migrarDiaECenas(elo)
  return elo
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
