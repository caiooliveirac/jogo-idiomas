// Porta de entrada da fatia jogável da missão #1070 (finalista #1 do crivo: "Conta da palavra").
// Zero DOM, zero rede, zero `if` de personagem ou cidade.
//
// Onde está cada peça da fatia:
// - dados da cidade: `src/content/<cidade>-prototipo-pedagogia.ts` (Freiburg: lousa da Frau Hug,
//   transferência na banca da Frau Yilmaz), com o manifesto `PrototipoPedagogiaDef`;
// - este módulo: contrato do manifesto, validação contra o conteúdo real da cidade e o interruptor
//   `ativo`, que decide o que o jogo oferece (a fatia sai do jogo sem apagar nenhum save);
// - motor da mecânica: `conta-palavra.ts` (abrir, ajuda, quitar, transferência, humor, teto 1/idioma),
//   com o estado salvo em `conta-palavra-estado.ts`; a API dele é reexportada aqui;
// - tela: `src/ui/conta-palavra.ts` (lousa `#conta-palavra` e nota na margem do Caderno), ligada em `src/main.ts`.
import {
  abrirContaPalavra,
  contaProxima,
  contaQueBloqueia,
  contasAbertasDoIdioma,
  normalizeContaPalavra,
  normalizeContasPalavraMap,
  notaMargemConta,
  novaTentativaSemAjuda,
  npcValidoParaConta,
  registrarAjudaConta,
  respostasDaConta,
  sairDaContaSemTravar,
  tentarQuitarConta,
  textoEntregaResposta,
  validarContaDef,
  visitarContaPalavra,
  type ContaPalavraDef,
  type ContaPalavraEstado,
  type ContaProximaMatch,
  type ContasPalavraMapa,
  type DesfechoConta,
  type ResultadoTentativaConta,
  type VisitaConta,
} from './conta-palavra.ts'
import { LEVELS, type CityContent, type Level } from './types.ts'

export {
  abrirContaPalavra,
  contaProxima,
  contaQueBloqueia,
  contasAbertasDoIdioma,
  normalizeContaPalavra,
  normalizeContasPalavraMap,
  notaMargemConta,
  novaTentativaSemAjuda,
  npcValidoParaConta,
  registrarAjudaConta,
  respostasDaConta,
  sairDaContaSemTravar,
  tentarQuitarConta,
  textoEntregaResposta,
  validarContaDef,
  visitarContaPalavra,
  type ContaPalavraDef,
  type ContaPalavraEstado,
  type ContaProximaMatch,
  type ContasPalavraMapa,
  type DesfechoConta,
  type ResultadoTentativaConta,
  type VisitaConta,
}

export const PROTOTIPO_PEDAGOGIA_SCHEMA = 1 as const

/** Mecânicas que já têm fatia jogável. Só a finalista #1 foi prototipada; #2 e #3 esperam o sim do Caio. */
export const MECANICAS_PROTOTIPO = ['conta-palavra'] as const
export type MecanicaPrototipo = typeof MECANICAS_PROTOTIPO[number]

/** Manifesto de uma fatia pedagógica numa cidade: o que entra no jogo e de onde veio a decisão. */
export interface PrototipoPedagogiaDef {
  v: typeof PROTOTIPO_PEDAGOGIA_SCHEMA
  id: string
  mecanica: MecanicaPrototipo
  /** Issue da missão que escolheu a mecânica (crivo em `docs/missoes/issue-<missao>/crivo-e-finalistas.md`). */
  missao: number
  /** Posição da mecânica no Top 3 do crivo (1 a 3). */
  finalista: 1 | 2 | 3
  cityId: string
  lang: string
  /**
   * Interruptor da fatia. `false` tira a lousa, a margem do Caderno e a rota `?conta=` do jogo;
   * `g.state.contas` continua sendo lido e salvo como antes, então religar devolve a mesma lousa.
   */
  ativo: boolean
  /** Níveis em que a fatia roda com o mesmo id (graduação i+1, nunca tranca por nível). */
  niveis: readonly Level[]
  contas: readonly ContaPalavraDef[]
}

/** Parte do conteúdo da cidade que o manifesto precisa existir de verdade. */
export type CidadeDoPrototipo = Pick<CityContent, 'id' | 'lang' | 'npcs' | 'lexicon'>

/**
 * Confere o manifesto contra o conteúdo real da cidade: cada lousa passa em `validarContaDef`,
 * fica na cidade e no idioma do manifesto, cita moradores que existem (dono e transferência),
 * usa um termo do léxico da cidade e cobre A1, A2 e B1.
 */
export function validarPrototipoPedagogia(
  proto: PrototipoPedagogiaDef,
  city: CidadeDoPrototipo,
): { ok: boolean; erros: string[] } {
  const erros: string[] = []
  if (proto.v !== PROTOTIPO_PEDAGOGIA_SCHEMA) erros.push(`versão inválida: ${String(proto.v)} (esperado ${PROTOTIPO_PEDAGOGIA_SCHEMA})`)
  if (!proto.id?.trim()) erros.push('id ausente')
  if (!(MECANICAS_PROTOTIPO as readonly string[]).includes(proto.mecanica)) erros.push(`mecânica sem fatia: ${String(proto.mecanica)}`)
  if (!Number.isInteger(proto.missao) || proto.missao <= 0) erros.push(`missão inválida: ${String(proto.missao)}`)
  if (![1, 2, 3].includes(proto.finalista)) erros.push(`finalista fora do Top 3: ${String(proto.finalista)}`)
  if (typeof proto.ativo !== 'boolean') erros.push('ativo precisa ser true ou false')
  if (proto.cityId !== city.id) erros.push(`cidade do manifesto (${proto.cityId}) difere do conteúdo (${city.id})`)
  if (proto.lang !== city.lang) erros.push(`idioma do manifesto (${proto.lang}) difere da cidade (${city.lang})`)

  const niveis = Array.isArray(proto.niveis) ? proto.niveis : []
  for (const level of LEVELS) {
    if (!niveis.includes(level)) erros.push(`nível ${level} fora da fatia (A1, A2 e B1 rodam no mesmo id)`)
  }
  for (const level of niveis) {
    if (!LEVELS.includes(level)) erros.push(`nível desconhecido: ${String(level)}`)
  }

  const contas = Array.isArray(proto.contas) ? proto.contas : []
  if (contas.length === 0) erros.push('nenhuma lousa no manifesto')

  const npcs = new Set(city.npcs.map(n => n.id))
  const termos = new Set(city.lexicon.map(w => w.de))
  const vistos = new Set<string>()
  for (const def of contas) {
    const pre = `conta ${def.id || '(sem id)'}`
    if (vistos.has(def.id)) erros.push(`${pre}: id repetido`)
    vistos.add(def.id)
    for (const e of validarContaDef(def).erros) erros.push(`${pre}: ${e}`)
    if (def.cityId !== proto.cityId) erros.push(`${pre}: cidade ${def.cityId} fora do manifesto (${proto.cityId})`)
    if (def.lang !== proto.lang) erros.push(`${pre}: idioma ${def.lang} fora do manifesto (${proto.lang})`)
    if (!termos.has(def.termo)) erros.push(`${pre}: termo "${def.termo}" fora do léxico da cidade`)
    if (!npcs.has(def.donoNpcId)) erros.push(`${pre}: dono "${def.donoNpcId}" não mora na cidade`)
    for (const npcId of def.transferenciaNpcIds ?? []) {
      if (npcId === def.donoNpcId) erros.push(`${pre}: transferência "${npcId}" é o próprio dono`)
      if (!npcs.has(npcId)) erros.push(`${pre}: morador de transferência "${npcId}" não mora na cidade`)
      if (!def.transferenciaNomes?.[npcId]?.trim()) erros.push(`${pre}: transferência "${npcId}" sem nome na tela`)
    }
  }
  return { ok: erros.length === 0, erros }
}

/** Lousas que o jogo oferece: só as dos manifestos ligados (`ativo: true`). */
export function contasAtivas(protos: readonly PrototipoPedagogiaDef[]): ContaPalavraDef[] {
  return protos.filter(p => p.ativo === true).flatMap(p => p.contas)
}

/** Rota direta `?conta=<id>`: abre a lousa só se ela estiver ligada e for da cidade em jogo. */
export function contaDaRota(
  protos: readonly PrototipoPedagogiaDef[],
  contaId: string | null | undefined,
  cityId: string,
): ContaPalavraDef | null {
  const id = contaId?.trim()
  if (!id) return null
  return contasAtivas(protos).find(c => c.id === id && c.cityId === cityId) ?? null
}
