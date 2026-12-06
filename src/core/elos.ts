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
type EstadoVirtual = { profile?: ProfileByLang; hero?: Pick<Hero, 'collection'> }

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
  const alc = ELOS.indexOf(eloDe(pontosDemonstrados(state.profile, lang)))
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
